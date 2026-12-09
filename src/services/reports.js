"use strict";

function createReportsService({ db, dateText, localDate, fail, financialSummary }) {
  async function report(salonId, url) {
    const start = dateText(url.searchParams.get("from") || localDate().slice(0, 7) + "-01", "Início", false),
      end = dateText(url.searchParams.get("to") || localDate(), "Fim", false);
    if (start > end) fail(400, "O período inicial deve ser anterior ao final.");
    const totals = await financialSummary(salonId, start, end),
      byCategory = await db.prepare("SELECT COALESCE(c.name,'Sem categoria') AS category,t.type,SUM(t.amount_cents) AS cents,COUNT(*) AS count FROM financial_transactions t LEFT JOIN categories c ON c.id=t.category_id AND c.salon_id=t.salon_id WHERE t.salon_id=? AND t.status='paid' AND t.paid_date>=? AND t.paid_date<=? GROUP BY c.name,t.type ORDER BY cents DESC").all(salonId, start, end),
      services = await db.prepare("SELECT ai.service_name AS name,SUM(ai.price_cents) AS revenue,COUNT(*) AS count,SUM(CAST((CAST(ai.price_cents AS BIGINT)*ai.commission_bps+5000)/10000 AS BIGINT)) AS commission FROM appointment_items ai JOIN appointments a ON a.id=ai.appointment_id AND a.salon_id=ai.salon_id WHERE ai.salon_id=? AND a.status='completed' AND substr(a.starts_at,1,10)>=? AND substr(a.starts_at,1,10)<=? GROUP BY ai.service_name ORDER BY revenue DESC").all(salonId, start, end),
      late = await db.prepare("SELECT id,type,description,amount_cents,due_date FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date<? ORDER BY due_date").all(salonId, localDate()),
      commissions = await db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS accrued,COALESCE(SUM(CASE WHEN status='paid' THEN amount_cents ELSE 0 END),0) AS paid,COUNT(*) AS count FROM commissions WHERE salon_id=? AND substr(created_at,1,10)>=? AND substr(created_at,1,10)<=?").get(salonId, start, end),
      flow = await db.prepare("SELECT paid_date AS day,SUM(CASE WHEN type='income' THEN amount_cents ELSE -amount_cents END) AS net FROM financial_transactions WHERE salon_id=? AND status='paid' AND paid_date>=? AND paid_date<=? GROUP BY paid_date ORDER BY paid_date").all(salonId, start, end);
    return {
      period: {
        start,
        end
      },
      totals,
      byCategory,
      services,
      late,
      commissions,
      flow,
      criteria: "Receitas e despesas consideram apenas lançamentos pagos e data de pagamento no período. Serviços consideram atendimentos concluídos."
    };
  }
  return { report };
}

module.exports = { createReportsService };
