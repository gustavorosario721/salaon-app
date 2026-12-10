"use strict";

function createDashboardService({ db, monthBounds, priorMonth, localDate }) {
  async function financialSummary(salonId, start, end) {
    const r = await db.prepare("SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount_cents ELSE 0 END),0) AS income,COALESCE(SUM(CASE WHEN type='expense' THEN amount_cents ELSE 0 END),0) AS expense,COUNT(*) AS n FROM financial_transactions WHERE salon_id=? AND status='paid' AND paid_date>=? AND paid_date<=?").get(salonId, start, end);
    return {
      income: r.income,
      expense: r.expense,
      net: r.income - r.expense,
      count: r.n
    };
  }
  async function dashboard(salonId, month) {
    const r = monthBounds(month),
      p = priorMonth(r.month),
      current = await financialSummary(salonId, r.start, r.end),
      previous = await financialSummary(salonId, p.start, p.end),
      todayDate = localDate();
    const balance = (await db.prepare("SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount_cents ELSE -amount_cents END),0) AS cents FROM financial_transactions WHERE salon_id=? AND status='paid'").get(salonId)).cents;
    const receivable = await db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS cents,COUNT(*) AS n FROM financial_transactions WHERE salon_id=? AND type='income' AND status='pending'").get(salonId);
    const payable = await db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS cents,COUNT(*) AS n FROM financial_transactions WHERE salon_id=? AND type='expense' AND status='pending'").get(salonId);
    const overdue = await db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS cents,COUNT(*) AS n FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date<?").get(salonId, todayDate);
    const overdueItems = await db.prepare("SELECT id,type,description,amount_cents,due_date FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date<? ORDER BY due_date,id LIMIT 4").all(salonId, todayDate);
    const commission = await db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS cents,COUNT(*) AS n FROM commissions WHERE salon_id=? AND status='pending'").get(salonId);
    const daily = await db.prepare("SELECT paid_date AS day,SUM(CASE WHEN type='income' THEN amount_cents ELSE -amount_cents END) AS net,SUM(CASE WHEN type='income' THEN amount_cents ELSE 0 END) AS income,SUM(CASE WHEN type='expense' THEN amount_cents ELSE 0 END) AS expense FROM financial_transactions WHERE salon_id=? AND status='paid' AND paid_date>=? AND paid_date<=? GROUP BY paid_date ORDER BY paid_date").all(salonId, r.start, r.end);
    const upcomingSummary = await db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS cents,COUNT(*) AS n FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date>=?").get(salonId, todayDate);
    const upcoming = await db.prepare("SELECT id,type,description,amount_cents,due_date,status FROM financial_transactions WHERE salon_id=? AND status='pending' AND due_date>=? ORDER BY due_date,id LIMIT 5").all(salonId, todayDate);
    const appointments = await db.prepare("SELECT a.id,a.starts_at,a.status,a.payment_status,a.total_cents,c.name AS client_name,p.name AS professional_name FROM appointments a LEFT JOIN clients c ON c.id=a.client_id AND c.salon_id=a.salon_id LEFT JOIN professionals p ON p.id=a.professional_id AND p.salon_id=a.salon_id WHERE a.salon_id=? AND a.starts_at>=? AND a.starts_at<? AND a.status IN ('scheduled','confirmed') ORDER BY a.starts_at LIMIT 6").all(salonId, todayDate + "T00:00:00", localDate(8) + "T00:00:00");
    const activity = {
      appointmentsToday: (await db.prepare("SELECT COUNT(*) AS n FROM appointments WHERE salon_id=? AND starts_at>=? AND starts_at<? AND status NOT IN ('cancelled','no_show','blocked')").get(salonId, todayDate + "T00:00:00", localDate(1) + "T00:00:00")).n,
      completedToday: (await db.prepare("SELECT COUNT(*) AS n FROM appointments WHERE salon_id=? AND starts_at>=? AND starts_at<? AND status='completed'").get(salonId, todayDate + "T00:00:00", localDate(1) + "T00:00:00")).n,
      completedMonth: (await db.prepare("SELECT COUNT(*) AS n FROM appointments WHERE salon_id=? AND status='completed' AND substr(starts_at,1,10)>=? AND substr(starts_at,1,10)<=?").get(salonId, r.start, r.end)).n,
      clientsActive: (await db.prepare("SELECT COUNT(*) AS n FROM clients WHERE salon_id=? AND active=1").get(salonId)).n,
      topProfessional: (await db.prepare("SELECT p.name,COUNT(*) AS appointments,COALESCE(SUM(a.total_cents),0) AS revenue FROM appointments a JOIN professionals p ON p.id=a.professional_id AND p.salon_id=a.salon_id WHERE a.salon_id=? AND a.status='completed' AND substr(a.starts_at,1,10)>=? AND substr(a.starts_at,1,10)<=? GROUP BY p.id ORDER BY appointments DESC,revenue DESC,p.name LIMIT 1").get(salonId, r.start, r.end)) || null
    };
    return {
      month: r.month,
      period: {
        start: r.start,
        end: r.end
      },
      asOf: todayDate,
      current,
      previous,
      previousTotals: previous,
      balance,
      receivable,
      payable,
      overdue,
      overdueItems,
      commission: commission.cents,
      commissionCount: commission.n,
      daily,
      upcomingSummary,
      upcoming,
      appointments,
      activity,
      hasPrevious: previous.count > 0
    };
  }
  return { financialSummary, dashboard };
}

module.exports = { createDashboardService };
