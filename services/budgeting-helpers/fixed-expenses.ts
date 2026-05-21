import db from '@/database';
import { syncRecurringBillInstances } from '@/services/recurring-bill-instances';
import { formatCompetence } from '@/utils/billing';

/**
 * Soma contas fixas recorrentes do mês civil atual.
 * Usa valor da instância quando existir; senão, o valor padrão do template
 * (instâncias podem não existir se o vencimento do mês já passou).
 */
export function getRecurringFixedExpensesEstimate(reference = new Date()): number {
  syncRecurringBillInstances();

  const year = reference.getFullYear();
  const month = reference.getMonth() + 1;
  const monthCompetence = formatCompetence(year, month);
  const yearCompetence = String(year);

  const monthlyRow = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(
       COALESCE(
         (SELECT i.amount FROM recurring_bill_instances i
          WHERE i.templateId = t.id AND i.competence = ?),
         t.defaultAmount
       )
     ), 0) AS total
     FROM recurring_bill_templates t
     WHERE t.active = 1 AND t.billType = 'fixed'
       AND t.defaultAmount > 0
       AND t.recurrence IN ('monthly', 'none')`,
    [monthCompetence]
  );

  let total = monthlyRow?.total ?? 0;

  // Contas anuais entram no mês de vencimento (janeiro).
  if (month === 1) {
    const yearlyRow = db.getFirstSync<{ total: number }>(
      `SELECT COALESCE(SUM(
         COALESCE(
           (SELECT i.amount FROM recurring_bill_instances i
            WHERE i.templateId = t.id AND i.competence = ?),
           t.defaultAmount
         )
       ), 0) AS total
       FROM recurring_bill_templates t
       WHERE t.active = 1 AND t.billType = 'fixed'
         AND t.defaultAmount > 0
         AND t.recurrence = 'yearly'`,
      [yearCompetence]
    );
    total += yearlyRow?.total ?? 0;
  }

  return total;
}
