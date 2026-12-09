"use strict";

function createNotificationsService({ db, localDate }) {
  async function notifications(session) {
    const sid = session.salon_id,
      todayDate = localDate(),
      tomorrow = localDate(1),
      week = localDate(8),
      items = [];
    if (session.role === "owner") {
      const overdue = await db.prepare("SELECT COUNT(*) AS n,COALESCE(SUM(amount_cents),0) AS cents FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date<?").get(sid, todayDate);
      if (overdue.n) items.push({
        id: "overdue",
        title: overdue.n + " conta(s) vencida(s)",
        detail: "Total pendente: " + (overdue.cents / 100).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        }),
        page: "finance"
      });
      const payable = await db.prepare("SELECT COUNT(*) AS n FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date>=? AND due_date<?").get(sid, todayDate, week);
      if (payable.n) items.push({
        id: "due-week",
        title: payable.n + " vencimento(s) nesta semana",
        detail: "Confira as contas a pagar e a receber.",
        page: "finance"
      });
      const commission = await db.prepare("SELECT COUNT(*) AS n,COALESCE(SUM(amount_cents),0) AS cents FROM commissions WHERE salon_id=? AND status='pending'").get(sid);
      if (commission.n) items.push({
        id: "commission",
        title: commission.n + " comissão(ões) aguardam pagamento",
        detail: "Total pendente: " + (commission.cents / 100).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        }),
        page: "team"
      });
    }
    if (session.role === "owner" || session.role === "reception") {
      const pending = await db.prepare("SELECT COUNT(*) AS n FROM appointments WHERE salon_id=? AND status='scheduled' AND substr(starts_at,1,10)>=? AND substr(starts_at,1,10)<?").get(sid, todayDate, week);
      if (pending.n) items.push({
        id: "confirm",
        title: pending.n + " atendimento(s) aguardam confirmação",
        detail: "Há horários agendados nos próximos 7 dias.",
        page: "agenda"
      });
      const receive = await db.prepare("SELECT COUNT(*) AS n FROM appointments WHERE salon_id=? AND status='completed' AND payment_status='pending' AND substr(starts_at,1,10)>=? AND substr(starts_at,1,10)<?").get(sid, "0000-01-01", tomorrow);
      if (receive.n) items.push({
        id: "receive",
        title: receive.n + " atendimento(s) concluídos sem recebimento",
        detail: "O pagamento ainda precisa ser registrado pela equipe.",
        page: "agenda"
      });
    }
    if (session.role === "professional") {
      const next = await db.prepare("SELECT COUNT(*) AS n,MIN(starts_at) AS next_at FROM appointments WHERE salon_id=? AND professional_id=? AND status IN ('scheduled','confirmed') AND substr(starts_at,1,10)>=? AND substr(starts_at,1,10)<?").get(sid, session.professional_id || -1, todayDate, week);
      if (next.n) items.push({
        id: "my-agenda",
        title: next.n + " atendimento(s) na sua agenda",
        detail: "Próximo horário: " + new Intl.DateTimeFormat("pt-BR", {
          timeZone: "America/Bahia",
          weekday: "short",
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23"
        }).format(new Date(next.next_at)),
        page: "agenda"
      });
      const comm = await db.prepare("SELECT COUNT(*) AS n,COALESCE(SUM(amount_cents),0) AS cents FROM commissions WHERE salon_id=? AND professional_id=? AND status='pending'").get(sid, session.professional_id || -1);
      if (comm.n) items.push({
        id: "my-commission",
        title: "Comissões pendentes",
        detail: comm.n + " demonstrativo(s) · " + (comm.cents / 100).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        }),
        page: "dashboard"
      });
    }
    return {
      items: items.slice(0, 8),
      generated_at: new Date().toISOString()
    };
  }
  return { notifications };
}

module.exports = { createNotificationsService };
