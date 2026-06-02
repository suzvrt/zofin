import db from '@/database';
import { isInvestmentTransactionType } from '@/constants/financial-transaction';
import { competenceToPurchaseDate } from '@/utils/billing';
import type { AnalyticsPeriod } from '@/services/financial/analytics';

function inPeriod(isoDate: string, period: AnalyticsPeriod): boolean {
  const d = isoDate.slice(0, 10);
  return d >= period.start && d <= period.end;
}

/**
 * Gastos realizados no ciclo: conta + cartão (por competência).
 * Faturas pendentes entram só o saldo não contado aqui (ver cycle-obligations).
 */
export function getCycleExpensesTotal(period: AnalyticsPeriod): number {
  const accountRows = db.getAllSync<{ amount: number; createdAt: string; transactionType: string; affectsAnalytics: number }>(
    `SELECT amount, createdAt, transactionType, affectsAnalytics
     FROM transactions
     WHERE type = 'expense'
       AND transactionType NOT IN ('invoice_payment', 'transfer', 'investment_deposit', 'investment_withdrawal')
       AND date(createdAt) >= date(?)
       AND date(createdAt) <= date(?)`,
    [period.start, period.end]
  );

  let accountTotal = 0;
  for (const row of accountRows) {
    if (!row.affectsAnalytics) continue;
    if (isInvestmentTransactionType(row.transactionType as never)) continue;
    accountTotal += row.amount;
  }

  const creditRows = db.getAllSync<{ amount: number; competence: string }>(
    `SELECT ct.amount, i.competence
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     WHERE i.competence >= ? AND i.competence <= ?`,
    [period.start.slice(0, 7), period.end.slice(0, 7)]
  );

  let creditTotal = 0;
  for (const row of creditRows) {
    const attribution = competenceToPurchaseDate(row.competence).slice(0, 10);
    if (inPeriod(attribution, period)) {
      creditTotal += row.amount;
    }
  }

  return accountTotal + creditTotal;
}
