import db from '@/database';
import { getCurrentMonthPeriod } from '@/services/financial/analytics';

/** Soma contas fixas recorrentes da competência atual (sugestão para o plano). */
export function getRecurringFixedExpensesEstimate(reference = new Date()): number {
  const period = getCurrentMonthPeriod(reference);
  const competence = period.start.slice(0, 7);

  const row = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(i.amount), 0) AS total
     FROM recurring_bill_instances i
     JOIN recurring_bill_templates t ON t.id = i.templateId
     WHERE t.active = 1 AND t.billType = 'fixed' AND i.competence = ?`,
    [competence]
  );

  return row?.total ?? 0;
}
