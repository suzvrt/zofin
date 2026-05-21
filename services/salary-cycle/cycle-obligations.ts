import db from '@/database';
import { competenceToPurchaseDate } from '@/utils/billing';
import { getPayablesDashboard, listAllPayables } from '@/services/payables';
import type { AnalyticsPeriod } from '@/services/financial/analytics';
import { compareDueDates } from '@/utils/payable-status';
import type { PayableItem } from '@/types/payables';

function inPeriod(isoDate: string, period: AnalyticsPeriod): boolean {
  const d = isoDate.slice(0, 10);
  return d >= period.start.slice(0, 10) && d <= period.end.slice(0, 10);
}

/** Compras da fatura já contabilizadas como gasto do ciclo (por competência). */
function getCreditChargesInCycleForInvoice(
  invoiceId: number,
  period: AnalyticsPeriod
): number {
  const rows = db.getAllSync<{ amount: number; competence: string }>(
    `SELECT ct.amount, i.competence
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     WHERE ct.invoiceId = ?`,
    [invoiceId]
  );

  let sum = 0;
  for (const row of rows) {
    const attribution = competenceToPurchaseDate(row.competence).slice(0, 10);
    if (inPeriod(attribution, period)) {
      sum += row.amount;
    }
  }
  return sum;
}

/**
 * Valor da obrigação para o cálculo de disponível.
 * Faturas de cartão: total da fatura menos compras já contadas nos gastos do ciclo.
 */
export function getPayableAmountForAvailability(
  payable: PayableItem,
  period: AnalyticsPeriod
): number {
  if (payable.sourceType !== 'credit_card_invoice') {
    return payable.amount;
  }

  const alreadyInCycleExpenses = getCreditChargesInCycleForInvoice(
    payable.sourceId,
    period
  );
  return Math.max(0, payable.amount - alreadyInCycleExpenses);
}

function dueBeforeNextPay(dueDate: string, nextPayDate: string): boolean {
  return dueDate.slice(0, 10) < nextPayDate.slice(0, 10);
}

/** Contas e faturas que vencem antes do próximo salário e ainda não foram pagas. */
export function getPendingObligationsBeforeNextPay(
  nextPayDate: string,
  period: AnalyticsPeriod
): {
  items: PayableItem[];
  total: number;
} {
  const items = listAllPayables()
    .filter(
      (p) =>
        p.status !== 'paid' &&
        dueBeforeNextPay(p.dueDate, nextPayDate) &&
        p.amount > 0
    )
    .sort((a, b) => compareDueDates(a.dueDate, b.dueDate));

  const total = items.reduce(
    (sum, p) => sum + getPayableAmountForAvailability(p, period),
    0
  );
  return { items, total };
}

/** Todas as obrigações relevantes (pagas e pendentes) até o próximo salário. */
export function getObligationsChecklistBeforeNextPay(nextPayDate: string): PayableItem[] {
  const dash = getPayablesDashboard();
  const pending = [...dash.overdue, ...dash.upcoming].filter(
    (p) => dueBeforeNextPay(p.dueDate, nextPayDate) && p.amount > 0
  );
  const paid = dash.recentlyPaid.filter(
    (p) => dueBeforeNextPay(p.dueDate, nextPayDate) && p.amount > 0
  );

  return [...pending, ...paid].sort((a, b) => compareDueDates(a.dueDate, b.dueDate));
}
