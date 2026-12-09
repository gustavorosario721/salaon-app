"use strict";

// Serviço do Copiloto: análise local, redação segura e histórico.
// Dependências explícitas mantêm as regras existentes sem acoplar este domínio
// ao dispatcher HTTP.
function createCopilotService({ db, dashboard, localDate, monthBounds, OWNER, requireRole, requiredText }) {
  function normalizeQuestion(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }
  async function insights(salonId, question, range) {
    const d = await dashboard(salonId, range.month),
      q = normalizeQuestion(question),
      todayDate = localDate(),
      cutoff = localDate(-60),
      money = cents => new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
      }).format(Number(cents || 0) / 100);
    const best = await db.prepare("SELECT ai.service_name AS name,SUM(ai.price_cents) AS revenue,COUNT(*) AS count FROM appointment_items ai JOIN appointments a ON a.id=ai.appointment_id AND a.salon_id=ai.salon_id WHERE ai.salon_id=? AND a.status='completed' AND substr(a.starts_at,1,10)>=? AND substr(a.starts_at,1,10)<=? GROUP BY ai.service_name ORDER BY revenue DESC,count DESC,ai.service_name LIMIT 5").all(salonId, range.start, range.end);
    const top = await db.prepare("SELECT COALESCE(c.name,'Sem categoria') AS name,SUM(t.amount_cents) AS cents FROM financial_transactions t LEFT JOIN categories c ON c.id=t.category_id AND c.salon_id=t.salon_id WHERE t.salon_id=? AND t.type='expense' AND t.status='paid' AND t.paid_date>=? AND t.paid_date<=? GROUP BY c.name ORDER BY cents DESC LIMIT 3").all(salonId, range.start, range.end);
    const professionals = await db.prepare("SELECT p.name,COUNT(*) AS appointments,COALESCE(SUM(a.total_cents),0) AS revenue,COALESCE((SELECT SUM(cm.amount_cents) FROM commissions cm WHERE cm.salon_id=p.salon_id AND cm.professional_id=p.id AND cm.status='pending'),0) AS pending_commission FROM appointments a JOIN professionals p ON p.id=a.professional_id AND p.salon_id=a.salon_id WHERE a.salon_id=? AND a.status='completed' AND substr(a.starts_at,1,10)>=? AND substr(a.starts_at,1,10)<=? GROUP BY p.id ORDER BY appointments DESC,revenue DESC,p.name LIMIT 5").all(salonId, range.start, range.end);
    const previousStart = new Date(Date.UTC(Number(range.month.slice(0, 4)), Number(range.month.slice(5, 7)) - 4, 1)).toISOString().slice(0, 10);
    const history = await db.prepare("SELECT COALESCE(c.name,'Sem categoria') AS name,SUM(t.amount_cents) AS cents,COUNT(*) AS count FROM financial_transactions t LEFT JOIN categories c ON c.id=t.category_id AND c.salon_id=t.salon_id WHERE t.salon_id=? AND t.type='expense' AND t.status='paid' AND t.paid_date>=? AND t.paid_date<? GROUP BY c.name").all(salonId, previousStart, range.start);
    const recent = await db.prepare("SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount_cents ELSE -amount_cents END),0) AS net,COUNT(DISTINCT paid_date) AS active_days FROM financial_transactions WHERE salon_id=? AND status='paid' AND paid_date>=? AND paid_date<=?").get(salonId, localDate(-29), todayDate);
    const unusual = top.map(x => {
      const h = history.find(y => y.name === x.name);
      return h && h.count >= 3 && x.cents > h.cents / 3 * 1.5 && x.cents - h.cents / 3 >= 5000 ? {
        name: x.name,
        current: x.cents,
        monthly_average: Math.round(h.cents / 3),
        samples: h.count
      } : null;
    }).filter(Boolean);
    const completedClientCount = (await db.prepare("SELECT COUNT(*) AS n FROM (SELECT c.id FROM clients c JOIN appointments a ON a.client_id=c.id AND a.salon_id=c.salon_id AND a.status='completed' WHERE c.salon_id=? AND c.active=1 GROUP BY c.id HAVING MAX(substr(a.starts_at,1,10))<?)").get(salonId, cutoff)).n;
    const completedClients = await db.prepare("SELECT c.id,c.name,MAX(substr(a.starts_at,1,10)) AS last_visit,(SELECT ai.service_name FROM appointment_items ai JOIN appointments aa ON aa.id=ai.appointment_id AND aa.salon_id=ai.salon_id WHERE aa.salon_id=c.salon_id AND aa.client_id=c.id AND aa.status='completed' GROUP BY ai.service_name ORDER BY COUNT(*) DESC,SUM(ai.price_cents) DESC,ai.service_name LIMIT 1) AS frequent_service FROM clients c JOIN appointments a ON a.client_id=c.id AND a.salon_id=c.salon_id AND a.status='completed' WHERE c.salon_id=? AND c.active=1 GROUP BY c.id HAVING last_visit<? ORDER BY last_visit,c.name LIMIT 30").all(salonId, cutoff);
    const neverVisited = (await db.prepare("SELECT COUNT(*) AS n FROM clients c WHERE c.salon_id=? AND c.active=1 AND NOT EXISTS(SELECT 1 FROM appointments a WHERE a.salon_id=c.salon_id AND a.client_id=c.id AND a.status='completed')").get(salonId)).n;
    const apptRows = await db.prepare("SELECT starts_at,duration_minutes,status FROM appointments WHERE salon_id=? AND substr(starts_at,1,10)>=? AND substr(starts_at,1,10)<=? AND status IN ('scheduled','confirmed','completed','blocked')").all(salonId, range.start, range.end);
    const peakHours = await db.prepare("SELECT substr(starts_at,12,2) AS hour,COUNT(*) AS count FROM appointments WHERE salon_id=? AND substr(starts_at,1,10)>=? AND substr(starts_at,1,10)<=? AND status IN ('scheduled','confirmed','completed') GROUP BY hour ORDER BY count DESC,hour LIMIT 3").all(salonId, range.start, range.end);
    const salon = await db.prepare("SELECT opening_hours FROM salons WHERE id=?").get(salonId);
    let opening = {};
    try {
      opening = JSON.parse(salon.opening_hours || "{}");
    } catch {}
    const weekdayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"],
      weekdayLabels = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"],
      weekdayStats = weekdayKeys.map((key, index) => ({
        key,
        index,
        days: 0,
        bookings: 0
      }));
    let openMinutes = 0;
    for (let ms = Date.parse(range.start + "T12:00:00Z"), endMs = Date.parse(range.end + "T12:00:00Z"); ms <= endMs; ms += 86400000) {
      const date = new Date(ms),
        day = weekdayStats[date.getUTCDay()],
        hours = opening[day.key];
      if (!hours || !hours.enabled) continue;
      day.days++;
      const [fh, fm] = String(hours.from || "09:00").split(":").map(Number),
        [th, tm] = String(hours.to || "18:00").split(":").map(Number);
      openMinutes += Math.max(0, th * 60 + tm - (fh * 60 + fm));
    }
    let bookedMinutes = 0;
    for (const appointment of apptRows) {
      bookedMinutes += Number(appointment.duration_minutes) || 0;
      const index = new Date(appointment.starts_at.slice(0, 10) + "T12:00:00Z").getUTCDay();
      if (appointment.status !== "blocked") weekdayStats[index].bookings++;
    }
    const occupancy = openMinutes ? Math.round(bookedMinutes / openMinutes * 100) : null,
      lowWeekdays = weekdayStats.filter(x => x.days).map(x => ({
        ...x,
        perOpenDay: x.bookings / x.days
      })).sort((a, b) => a.perOpenDay - b.perOpenDay).slice(0, 2);
    const serviceTotal = best.reduce((n, x) => n + x.revenue, 0),
      shareBps = serviceTotal ? Math.round(best[0].revenue * 10000 / serviceTotal) : 0,
      comparison = d.hasPrevious ? d.current.net - d.previous.net : null;
    const evidence = {
      periodo: range.month,
      recebido_centavos: d.current.income,
      despesas_pagas_centavos: d.current.expense,
      resultado_centavos: d.current.net,
      comparacao_mes_anterior_centavos: comparison,
      saldo_centavos: d.balance,
      a_receber_centavos: d.receivable.cents,
      a_pagar_centavos: d.payable.cents,
      vencido_centavos: d.overdue.cents,
      comissoes_pendentes_centavos: d.commission,
      principais_servicos: best,
      participacao_do_servico_lider_bps: shareBps,
      principais_despesas: top,
      despesas_acima_do_historico: unusual,
      profissionais_no_periodo: professionals,
      agenda: {
        atendimentos_registrados: apptRows.filter(x => x.status !== "blocked").length,
        minutos_reservados: bookedMinutes,
        minutos_de_funcionamento: openMinutes,
        ocupacao_percentual: occupancy,
        horarios_de_maior_volume: peakHours,
        dias_com_menor_volume: lowWeekdays.map(x => ({
          dia: weekdayLabels[x.index],
          atendimentos_por_dia_aberto: Number(x.perOpenDay.toFixed(1))
        })),
        periodo_com_dias_abertos: weekdayStats.reduce((n, x) => n + x.days, 0)
      },
      clientes: {
        sem_visita_concluida_ha_60_dias_ou_mais: completedClientCount,
        nunca_atenderam: neverVisited,
        limite_em_dias: 60
      },
      ultimos_30_dias: {
        resultado_centavos: recent.net,
        dias_com_movimento: recent.active_days
      }
    };
    let answer,
      privateItems = [];
    if (/cliente|retorn|voltar|fideliz|relacionamento/.test(q)) {
      privateItems = completedClients.slice(0, 12).map(x => ({
        name: x.name,
        last_visit: x.last_visit,
        frequent_service: x.frequent_service
      }));
      answer = completedClients.length ? "Encontrei " + completedClientCount + " cliente(s) sem visita concluída há pelo menos 60 dias. A lista mostra até 8 exemplos: " + privateItems.slice(0, 8).map(x => x.name + " (última visita em " + new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Bahia",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).format(new Date(x.last_visit + "T12:00:00")) + (x.frequent_service ? "; serviço frequente: " + x.frequent_service : "") + ")").join("; ") + ". Há também " + neverVisited + " cliente(s) sem visita concluída registrada. Uma ação possível é revisar consentimento de contato e oferecer um convite de retorno, sem presumir o motivo da ausência." : "Não há clientes ativas com visita concluída há 60 dias ou mais. " + neverVisited + " cliente(s) ainda não têm atendimento concluído registrado.";
    } else if (/profission|quem.*atend|mais atend/.test(q)) answer = professionals.length ? "No período, " + professionals[0].name + " realizou mais atendimentos concluídos (" + professionals[0].appointments + "), com receita registrada de " + money(professionals[0].revenue) + ". Comissões pendentes são exibidas separadamente e receita não equivale a lucro." : "Não há atendimentos concluídos no período para comparar profissionais.";else if (/agenda|horario|ocup|pico|vago|conflito/.test(q)) {
      const peak = peakHours[0],
        low = lowWeekdays[0];
      answer = "Na agenda de " + range.month + ", há " + evidence.agenda.atendimentos_registrados + " atendimento(s) e " + bookedMinutes + " minutos reservados." + (occupancy === null ? " O horário de funcionamento ainda não está configurado, então não calculei ocupação." : " A ocupação estimada é " + occupancy + "% das horas de funcionamento cadastradas; bloqueios também reservam horário.") + (peak ? " O horário de início com mais atendimentos é " + peak.hour + ":00 (" + peak.count + ")." : "") + (low ? " O menor volume médio aparece em " + weekdayLabels[low.index] + " (" + low.perOpenDay.toFixed(1).replace(".", ",") + " atendimento(s) por dia aberto)." : "") + (q.includes("conflito") ? " O cadastro recusa sobreposição para a mesma profissional; tentativas recusadas não são armazenadas." : "");
    } else if (/incom|atipic|anormal|fora do normal/.test(q)) answer = unusual.length ? "Pelo critério local (categoria com ao menos 3 lançamentos pagos nos 3 meses anteriores, atual acima de 1,5× a média e diferença de ao menos R$ 50), estas categorias ficaram acima do histórico: " + unusual.map(x => x.name + " (" + money(x.current) + " no mês; média anterior " + money(x.monthly_average) + ")").join("; ") + ". Isso é um sinal para revisar, não uma explicação da causa." : "Não há categoria que ultrapasse o critério de alerta neste mês. A comparação exige pelo menos 3 lançamentos pagos na categoria nos 3 meses anteriores.";else if (/compara|mes anterior|desempenho|evolu/.test(q)) answer = d.hasPrevious ? "O resultado líquido realizado em " + range.month + " foi " + money(d.current.net) + ", " + (comparison >= 0 ? "acima" : "abaixo") + " do mês anterior em " + money(Math.abs(comparison)) + ". Foram recebidos " + money(d.current.income) + " e pagas despesas de " + money(d.current.expense) + "." : "Ainda não há movimento pago no mês anterior para formar uma comparação.";else if (/concent|depend|participa/.test(q)) answer = best.length ? "O serviço com maior receita responde por " + (shareBps / 100).toFixed(1).replace(".", ",") + "% da receita de serviços concluídos (" + best[0].name + ", " + money(best[0].revenue) + " de " + money(serviceTotal) + "). A concentração é por serviço e não indica lucro." : "Não há atendimentos concluídos no período para calcular concentração por serviço.";else if (/servi|rent|vend|receita|fatur/.test(q)) answer = best.length ? "O serviço com maior receita em atendimentos concluídos é " + best[0].name + ", com " + money(best[0].revenue) + " em " + best[0].count + " atendimento(s). Isso mede receita, não lucro, pois custos de materiais não são registrados." : "Não há atendimentos concluídos no período para comparar serviços.";else if (/despes|gasto|custo/.test(q)) answer = top.length ? "As maiores categorias de despesas pagas são " + top.map(x => x.name + " (" + money(x.cents) + ")").join(", ") + ". A comparação usa somente despesas pagas." : "Não há despesas pagas neste período.";else if (/proje|previs|tend|caixa|saldo/.test(q)) answer = recent.active_days >= 10 ? "Nos últimos 30 dias o resultado líquido foi " + money(recent.net) + " em " + recent.active_days + " dias com movimentação. Uma referência linear para os próximos 30 dias seria cerca de " + money(recent.net) + ", sem considerar sazonalidade, compromissos ou eventos futuros; não é garantia. Saldo pago registrado: " + money(d.balance) + "." : "Ainda não há movimento em dias suficientes nos últimos 30 dias para estimar tendência do caixa.";else answer = "Em " + range.month + ", foram recebidos " + money(d.current.income) + ", pagas despesas de " + money(d.current.expense) + " e o resultado líquido realizado foi " + money(d.current.net) + ". Há " + money(d.overdue.cents) + " em vencimentos atrasados para revisar.";
    return {
      origin: "análise local",
      answer,
      evidence,
      privateItems,
      limits: "Baseado nos registros do salão. A ocupação compara minutos reservados com o horário cadastrado e inclui bloqueios; receita não é lucro. O copiloto não envia dados pessoais, não faz lançamentos e não substitui a conferência da equipe."
    };
  }
  async function redactPersonalQuestion(salonId, question) {
    let safe = question.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[e-mail]");
    safe = safe.replace(/\+?\d[\d\s().-]{6,}\d/g, m => m.replace(/\D/g, "").length >= 9 ? "[telefone]" : m);
    const names = (await db.prepare("SELECT name FROM clients WHERE salon_id=?").all(salonId)).map(x => x.name).filter(Boolean);
    for (const name of names) {
      const lower = safe.toLowerCase(),
        needle = name.toLowerCase();
      let at = lower.indexOf(needle);
      while (at >= 0) {
        safe = safe.slice(0, at) + "[cliente]" + safe.slice(at + name.length);
        const updated = safe.toLowerCase();
        at = updated.indexOf(needle, at + 9);
      }
    }
    return safe;
  }
  async function copilot(session, data) {
    requireRole(session, OWNER);
    const question = requiredText(data.question, "Pergunta", 500),
      safeQuestion = await redactPersonalQuestion(session.salon_id, question),
      range = monthBounds(data.month),
      local = await insights(session.salon_id, question, range),
      personalQuestion = /cliente|retorn|voltar|fideliz|relacionamento/i.test(normalizeQuestion(question));
    let result = local;
    if (!personalQuestion && process.env.AI_API_KEY && process.env.AI_BASE_URL && process.env.AI_MODEL) {
      try {
        const response = await fetch(process.env.AI_BASE_URL.replace(/\/$/, "") + "/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + process.env.AI_API_KEY
          },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            model: process.env.AI_MODEL,
            temperature: 0.2,
            messages: [{
              role: "system",
              content: "Você é a SalaON AI, consultora de gestão para salões. Responda exclusivamente em português brasileiro, em linguagem clara e concisa. Use somente os dados agregados fornecidos, indique período e limites, não invente valores, causas ou recomendações factuais e não execute ações financeiras. Nunca solicite nem tente inferir dados pessoais."
            }, {
              role: "user",
              content: "Pergunta: " + safeQuestion + "\nDados agregados autorizados: " + JSON.stringify(local.evidence)
            }]
          })
        });
        if (response.ok) {
          const payload = await response.json(),
            answer = payload.choices && payload.choices[0] && payload.choices[0].message && payload.choices[0].message.content;
          if (typeof answer === "string" && answer.trim()) result = {
            origin: "provedor configurado",
            answer: answer.trim().slice(0, 5000),
            evidence: local.evidence,
            privateItems: [],
            limits: local.limits
          };
        } else result = Object.assign({}, local, {
          origin: "análise local (provedor indisponível)"
        });
      } catch {
        result = Object.assign({}, local, {
          origin: "análise local (provedor indisponível)"
        });
      }
    }
    await db.prepare("INSERT INTO ai_conversations(salon_id,user_id,question,answer,origin,period,evidence_json,private_items_json) VALUES(?,?,?,?,?,?,?,?)").run(session.salon_id, session.id, safeQuestion, result.answer, result.origin, range.month, JSON.stringify(result.evidence || {}), JSON.stringify(result.privateItems || []));
    return result;
  }
  async function copilotHistory(session) {
    requireRole(session, OWNER);
    return (await db.prepare("SELECT id,question,answer,origin,period,evidence_json,private_items_json,created_at FROM ai_conversations WHERE salon_id=? AND user_id=? ORDER BY id DESC LIMIT 12").all(session.salon_id, session.id)).map(x => {
      let evidence = {},
        privateItems = [];
      try {
        evidence = JSON.parse(x.evidence_json || "{}");
      } catch {}
      try {
        privateItems = JSON.parse(x.private_items_json || "[]");
      } catch {}
      return {
        id: x.id,
        question: x.question,
        answer: x.answer,
        origin: x.origin,
        period: x.period,
        evidence,
        privateItems,
        created_at: x.created_at
      };
    });
  }

  return { copilot, copilotHistory };
}

module.exports = { createCopilotService };
