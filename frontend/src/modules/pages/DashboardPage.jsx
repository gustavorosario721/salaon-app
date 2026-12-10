import React, { useEffect, useMemo, useState } from 'react';
import { api, core, dateBR, greeting, money, monthLabel, todayLabel, PageState } from './pageUtils.js';

function monthOptions() {
  const [year, month] = core().today().slice(0, 7).split('-').map(Number);
  return Array.from({ length: 24 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    const value = date.toISOString().slice(0, 7);
    return <option value={value} key={value}>{monthLabel(value)}</option>;
  });
}

function getContext(data) {
  if (data.overdue?.n > 0) return { tone:'urgent', title:'Há vencimentos em atraso', message:`${data.overdue.n} conta(s) pendente(s), somando ${money(data.overdue.cents)}. Revise os prazos e registre os pagamentos quando forem recebidos.`, action:'dashboard-finance', label:'Revisar contas', from:'2000-01-01', to:data.asOf };
  if (!data.current?.count) return { tone:'quiet', title:'Ainda sem movimento pago', message:`Não há entradas ou despesas pagas em ${monthLabel(data.month)}. Registre os lançamentos para acompanhar o resultado real.`, action:'new-transaction', label:'Registrar lançamento' };
  if (data.current.net < 0) return { tone:'watch', title:'Resultado negativo no período', message:`As despesas pagas superam as entradas em ${monthLabel(data.month)}. Veja a distribuição por dia e categoria.`, action:'reports', label:'Analisar período' };
  if (data.upcomingSummary?.n > 0) return { tone:'watch', title:'Próximos vencimentos no radar', message:`${data.upcomingSummary.n} conta(s) somam ${money(data.upcomingSummary.cents)}. Os valores em aberto ficam fora do resultado realizado.`, action:'dashboard-finance', label:'Ver pendências', from:'2000-01-01', to:'2099-12-31' };
  return { tone:'clear', title:'Vencimentos em dia', message:'O resultado abaixo considera apenas entradas e despesas pagas neste período.' };
}

function DashboardChart({ data }) {
  const range = String(core().state.dashboardRange || 'month');
  const days = useMemo(() => {
    const start = data.period.start, end = data.period.end;
    const count = Math.max(1, Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000) + 1);
    const map = new Map((data.daily || []).map((row) => [row.day, row]));
    const result = Array.from({ length:count }, (_, index) => {
      const day = new Date(Date.parse(start + 'T12:00:00Z') + index * 86400000).toISOString().slice(0,10);
      const row = map.get(day);
      return { day, income:Number(row?.income || 0), expense:Number(row?.expense || 0), net:Number(row?.net || 0) };
    });
    if (data.month === data.asOf.slice(0,7)) result.splice(Number(data.asOf.slice(8,10)));
    const limit = range === 'month' ? result.length : Number(range);
    return result.slice(-limit);
  }, [data, range]);
  if (!days.length || !(data.daily || []).length) return <div className="dash-chart-empty"><strong>Sem movimento pago em {monthLabel(data.month)}</strong><span>Quando houver lançamentos pagos, entradas, despesas e resultado diário aparecerão aqui.</span><button className="button secondary small" data-action="new-transaction" type="button">Registrar lançamento</button></div>;
  const values = days.flatMap((day) => [day.income, day.expense, day.net]);
  const rawMin = Math.min(0, ...values), rawMax = Math.max(0, ...values);
  const span = Math.max(rawMax - rawMin, 1), low = rawMin - span * .08, high = rawMax + span * .08;
  const W=820,H=292,left=68,right=18,top=22,bottom=42,plotW=W-left-right,plotH=H-top-bottom;
  const x=(index)=>days.length===1?left+plotW/2:left+index*plotW/(days.length-1);
  const y=(value)=>top+(high-value)*plotH/(high-low);
  const series=[['income','Entradas recebidas'],['expense','Despesas pagas'],['net','Resultado líquido']];
  const paths=series.map(([key])=><path key={key} className={'pulse-line line-'+key} d={days.map((day,index)=>(index?'L':'M')+x(index).toFixed(1)+' '+y(day[key]).toFixed(1)).join(' ')}/>);
  const grid=Array.from({length:5},(_,index)=>{
    const value=high-(high-low)*index/4,yy=y(value);
    return <g key={index}><line className="pulse-grid" x1={left} y1={yy} x2={W-right} y2={yy}/><text className="pulse-axis" x={left-9} y={yy+4} textAnchor="end">{new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',notation:'compact',maximumFractionDigits:1}).format(value/100)}</text></g>;
  });
  const ticks=Array.from(new Set([0,Math.round((days.length-1)*.25),Math.round((days.length-1)*.5),Math.round((days.length-1)*.75),days.length-1]));
  return <>
    <div className="pulse-tools"><div className="chart-range" role="group" aria-label="Período do gráfico">{[['7','7 dias'],['14','14 dias'],['month','Mês']].map(([value,label])=><button key={value} type="button" data-action="dashboard-range" data-range={value} aria-pressed={range===value}>{label}</button>)}</div></div>
    <div className="pulse-chart-wrap"><svg className="pulse-svg" viewBox={'0 0 '+W+' '+H} role="group" aria-label={'Movimento financeiro diário de '+monthLabel(data.month)}>{grid}{paths}{days.map((day,index)=><g className="pulse-day" key={day.day} tabIndex="0" role="img" aria-label={dateBR(day.day)+' — entradas '+money(day.income)+', despesas '+money(day.expense)+', resultado '+money(day.net)}><title>{dateBR(day.day)+' | Entradas: '+money(day.income)+' | Despesas: '+money(day.expense)+' | Resultado: '+money(day.net)}</title><circle className="pulse-point point-income" cx={x(index)} cy={y(day.income)} r="3.2"/><circle className="pulse-point point-expense" cx={x(index)} cy={y(day.expense)} r="3.2"/><circle className="pulse-point point-net" cx={x(index)} cy={y(day.net)} r="3.2"/></g>)}{ticks.map((index)=><text key={index} className="pulse-axis pulse-date" x={x(index)} y={H-13} textAnchor="middle">{days[index].day.slice(8,10)+'/'+days[index].day.slice(5,7)}</text>)}</svg></div>
    <div className="pulse-legend"><span><i className="legend-dot dot-income"/>Entradas recebidas</span><span><i className="legend-dot dot-expense"/>Despesas pagas</span><span><i className="legend-dot dot-net"/>Resultado líquido</span></div>
    <details className="chart-data"><summary>Ver valores diários em tabela</summary><div className="chart-table-wrap"><table className="chart-table"><thead><tr><th>Dia</th><th>Entradas</th><th>Despesas</th><th>Resultado</th></tr></thead><tbody>{days.map((day)=><tr key={day.day}><th>{dateBR(day.day)}</th><td>{money(day.income)}</td><td>{money(day.expense)}</td><td>{money(day.net)}</td></tr>)}</tbody></table></div></details>
  </>;
}

export function DashboardPage() {
  const month = core().state.month;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { setData(await api('/api/dashboard?month=' + encodeURIComponent(month))); }
    catch (err) { setError(err.message || 'Não foi possível carregar o painel.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [month]);
  if (loading || error || !data) return <PageState loading={loading} error={error} onRetry={load} />;
  const user = core().state.user || {};
  const firstName = (user.name || '').trim().split(/\s+/)[0] || 'gestora';
  const context = getContext(data);
  const activity = data.activity || {};
  const overdue = data.overdueItems || [];
  const upcoming = (data.upcoming || []).slice(0,3);
  const appointments = data.appointments || [];
  const comparison = data.hasPrevious ? 'Resultado ' + money(Math.abs(data.current.net-data.previous.net)) + (data.current.net-data.previous.net >= 0 ? ' acima' : ' abaixo') + ' ao mês anterior.' : 'Ainda não há movimento pago no período anterior.';
  return <section className="dashboard-page" aria-labelledby="dashboard-title">
    <header className="dash-welcome">
      <div className="welcome-main"><p className="dash-overline">CENTRAL DE GESTÃO <span className="overline-rule" /> {monthLabel(data.month)}</p>
        <h1 id="dashboard-title">{greeting()}, <em>{firstName}.</em></h1><p className="welcome-date">{todayLabel()}</p>
        <div className={'welcome-context dashboard-nudge nudge-'+context.tone}><span className="nudge-icon" aria-hidden="true"><svg viewBox="0 0 24 24">{context.tone==='urgent' ? <><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></> : context.tone==='watch' ? <><path d="M10.3 3.9 2.7 17.1A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.9L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/></> : context.tone==='clear' ? <path d="m5 12 4 4L19 6"/> : <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>}</svg></span><div><strong>{context.title}</strong><p>{context.message}</p></div>{context.action && <button className="nudge-action" type="button" {...(context.action==='reports'?{'data-page':'reports'}:{'data-action':context.action,'data-status':context.action==='dashboard-finance'?'pending':undefined,'data-from':context.from,'data-to':context.to})}>{context.label} →</button>}</div>
      </div>
      <div className="welcome-actions"><label className="month-picker"><span>Mês de análise</span><select id="dashboard-month" defaultValue={month}>{monthOptions()}</select></label>
        <div className="quick-actions"><button className="button primary dash-action" data-action="new-transaction" type="button">＋ Novo lançamento</button><button className="button secondary dash-action" data-action="new-client" type="button">＋ Nova cliente</button><button className="button secondary dash-action" data-page="agenda" type="button">Abrir agenda</button></div>
      </div>
    </header>
    <section className={'result-hero '+(data.current.net>0?'is-positive':data.current.net<0?'is-negative':'is-neutral')}>
      <div className="result-main"><div className="result-kicker">Resultado líquido realizado</div><h2 className="result-value">{money(data.current.net)}</h2><p className="result-period">{dateBR(data.period.start)} a {dateBR(data.period.end)} · pagamentos confirmados</p><div className="result-comparison">{comparison}</div></div>
      <div className="result-secondary"><div className="hero-metric"><span>Entradas recebidas</span><strong>{money(data.current.income)}</strong><small>Pagamentos do período</small></div><div className="hero-metric"><span>Despesas pagas</span><strong>{money(data.current.expense)}</strong><small>Saídas confirmadas</small></div><div className="hero-metric hero-balance"><span>Saldo acumulado</span><strong>{money(data.balance)}</strong><small>Total pago desde os primeiros registros</small></div><button className="hero-report-link" data-page="reports" type="button">Ver análise do período →</button></div>
    </section>
    <section className="dashboard-kpis" aria-label="Indicadores da operação">
      {[['Atendimentos hoje',activity.appointmentsToday||0,(activity.completedToday||0)+' concluído(s) hoje'],['Atendimentos concluídos',activity.completedMonth||0,'No período selecionado'],['Clientes ativas',activity.clientsActive||0,'Cadastros ativos no salão'],['Destaque da equipe',activity.topProfessional?.name||'—',activity.topProfessional?activity.topProfessional.appointments+' atendimento(s) concluído(s) no mês':'Sem conclusão no período']].map(([label,value,foot],index)=><article className="dashboard-kpi" key={label}><span className="kpi-index">0{index+1}</span><span className="kpi-label">{label}</span><strong>{value}</strong><small>{foot}</small></article>)}
    </section>
    <div className="dashboard-columns">
      <section className="pulse-panel"><div className="dash-section-head"><div><p className="dash-overline">ENTRADAS · SAÍDAS · RESULTADO</p><h2>Pulso financeiro</h2><p>Movimento pago por dia em {monthLabel(data.month)}.</p></div><button className="text-link" data-page="reports" type="button">Abrir relatórios →</button></div><DashboardChart data={data}/></section>
      <aside className="radar-panel"><div className="dash-section-head radar-heading"><div><p className="dash-overline">AGORA · {dateBR(data.asOf)}</p><h2>Radar de atenção</h2></div><button className="icon-link" data-page="copilot" aria-label="Abrir Copiloto" type="button">✦</button></div>
        {data.overdue?.n ? <button className="radar-urgent" data-action="dashboard-finance" data-status="pending" data-from="2000-01-01" data-to={data.asOf} type="button"><span className="urgent-mark">!</span><span className="urgent-copy"><strong>{data.overdue.n} conta(s) vencida(s)</strong><small>Prioridade de hoje · abra os lançamentos pendentes</small></span><span className="urgent-total">{money(data.overdue.cents)}</span>→</button> : <div className="radar-clear"><span className="clear-mark">✓</span><div><strong>Nenhuma conta vencida</strong><small>Não há vencimentos pendentes anteriores a hoje.</small></div></div>}
        {overdue.length>0 && <div className="overdue-list">{overdue.slice(0,3).map((item)=><div className="overdue-row" key={item.id}><span><strong>{item.description||'Conta pendente'}</strong><small>Venceu em {dateBR(item.due_date)}</small></span><b>{money(item.amount_cents)}</b></div>)}</div>}
        <div className="radar-summary">{[['Em aberto a receber',money(data.receivable.cents),data.receivable.n+' lançamento(s) pendente(s)'],['Em aberto a pagar',money(data.payable.cents),data.payable.n+' lançamento(s) pendente(s)'],['Comissões pendentes',money(data.commission),data.commissionCount+' demonstrativo(s) sem pagamento']].map(([label,value,foot])=><div className="radar-stat" key={label}><span>{label}</span><strong>{value}</strong><small>{foot}</small><button className="inline-dash-link" data-action="dashboard-finance" data-status="pending" data-from="2000-01-01" data-to="2099-12-31" type="button">Ver pendências →</button></div>)}</div>
        <div className="upcoming-heading"><div><strong>Próximos vencimentos</strong><span>{data.upcomingSummary.n} conta(s) · {money(data.upcomingSummary.cents)}</span></div><button className="text-link compact" data-action="dashboard-finance" data-status="pending" data-from="2000-01-01" data-to="2099-12-31" type="button">Financeiro →</button></div>
        {upcoming.length ? <div className="due-list">{upcoming.map((item)=><button className="due-row" key={item.id} data-action="dashboard-finance" data-status="pending" data-from="2000-01-01" data-to="2099-12-31" type="button"><span className="due-date">{dateBR(item.due_date)}</span><span className="due-copy"><strong>{item.description}</strong><small>{item.type==='income'?'A receber':'A pagar'}</small></span><span className={'due-amount '+(item.type==='income'?'positive':'negative')}>{money(item.amount_cents)}</span></button>)}</div> : <div className="due-empty">Sem contas com vencimento futuro informado.</div>}
      </aside>
    </div>
    <section className="agenda-live-panel"><div className="dash-section-head"><div><p className="dash-overline">ROTINA DO SALÃO · PRÓXIMOS 7 DIAS</p><h2>Agenda viva</h2><p>Atendimentos previstos ficam separados dos recebimentos confirmados.</p></div><div className="agenda-actions"><button className="button secondary small" data-page="agenda" type="button">Abrir agenda</button><button className="button primary small" data-action="new-appointment" type="button">Agendar horário</button></div></div>
      {appointments.length ? <div className="live-appointments">{appointments.map((item)=><article className="live-appointment" key={item.id}><div className="live-date"><strong>{new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Bahia',hour:'2-digit',minute:'2-digit'}).format(new Date(item.starts_at))}</strong><span>{dateBR(item.starts_at)}</span></div><div className="live-person"><strong>{item.client_name||'Cliente sem cadastro'}</strong><span>{item.professional_name||'Equipe'}</span></div><div className="live-payment"><span className={'payment-state '+(item.payment_status==='paid'?'paid':'pending')}>{item.payment_status==='paid'?'Recebido':'Previsto'}</span><strong>{money(item.total_cents)}</strong></div></article>)}</div> : <div className="agenda-empty"><div><strong>A agenda está livre neste horizonte.</strong><span>Abra a agenda para encontrar um horário ou crie um novo atendimento.</span></div><button className="button secondary small" data-action="new-appointment" type="button">Agendar horário</button></div>}
    </section>
  </section>;
}
