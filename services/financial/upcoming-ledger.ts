import db from '@/database';
import { listAllPayables, syncPayableSources } from '@/services/payables';
import {
  getFutureCreditTransactionCount,
  getFutureCreditTransactions,
} from '@/services/financial/analytics';
import { todayDateSql } from '@/services/financial/ledger-timing';
import { listFutureTransactions } from '@/services/forecasting/future-transactions';
import { clampHorizonDays } from '@/services/forecasting/horizon';
import { expandAllFutureOccurrences } from '@/services/forecasting/recurrence-expand';
import type { EconomicTransaction } from '@/types';
import type { FutureTransactionOccurrence } from '@/types/forecasting';

export type UpcomingLedgerEntry =
  | { kind: 'credit'; item: EconomicTransaction }
  | { kind: 'projection'; item: FutureTransactionOccurrence };

function sortKey(iso: string): number {
  return new Date(iso).getTime();
}

/** Próximos compromissos: parcelas futuras do cartão + projeções e contas agendadas. */
export function getUpcomingLedgerEntries(options?: {
  limit?: number;
  horizonDays?: number;
}): UpcomingLedgerEntry[] {
  const limit = options?.limit;
  const horizon = clampHorizonDays(options?.horizonDays);

  syncPayableSources();

  const credit = getFutureCreditTransactions().map(
    (item): UpcomingLedgerEntry => ({
      kind: 'credit',
      item,
    })
  );

  const transactions = listFutureTransactions('projected');
  const payables = listAllPayables().filter((p) => p.status !== 'paid');
  const projections = expandAllFutureOccurrences(transactions, payables, horizon).map(
    (item): UpcomingLedgerEntry => ({
      kind: 'projection',
      item,
    })
  );

  const merged = [...credit, ...projections].sort(
    (a, b) =>
      sortKey(a.kind === 'credit' ? a.item.date : a.item.scheduledDate) -
      sortKey(b.kind === 'credit' ? b.item.date : b.item.scheduledDate)
  );

  if (limit == null || limit <= 0) return merged;
  return merged.slice(0, limit);
}

/** Total de lançamentos futuros no horizonte (parcelas + projeções). */
export function getUpcomingLedgerTotalCount(horizonDays?: number): number {
  const horizon = clampHorizonDays(horizonDays);
  syncPayableSources();

  const creditCount = getFutureCreditTransactionCount();
  const transactions = listFutureTransactions('projected');
  const payables = listAllPayables().filter((p) => p.status !== 'paid');
  const projectionCount = expandAllFutureOccurrences(transactions, payables, horizon).length;

  return creditCount + projectionCount;
}

/** @deprecated Prefer getUpcomingLedgerTotalCount */
export function getUpcomingLedgerCount(horizonDays?: number): number {
  return getUpcomingLedgerTotalCount(horizonDays);
}

/** Indica se há lançamentos futuros sem expandir recorrências (prefetch leve). */
export function hasUpcomingLedgerEntries(): boolean {
  if (getFutureCreditTransactionCount() > 0) return true;

  const today = todayDateSql();
  const futureTxn = db.getFirstSync<{ n: number }>(
    `SELECT 1 AS n FROM future_transactions
     WHERE status = 'projected' AND date(scheduledDate) >= date(?)
     LIMIT 1`,
    [today]
  );
  if (futureTxn) return true;

  const bill = db.getFirstSync<{ n: number }>(
    `SELECT 1 AS n FROM recurring_bill_instances
     WHERE status IN ('pending', 'overdue') AND date(dueDate) >= date(?)
     LIMIT 1`,
    [today]
  );
  if (bill) return true;

  const invoice = db.getFirstSync<{ n: number }>(
    `SELECT 1 AS n FROM invoices i
     JOIN credit_cards c ON i.creditCardId = c.id
     WHERE c.active = 1 AND i.status IN ('open', 'closed')
       AND date(i.dueDate) >= date(?)
     LIMIT 1`,
    [today]
  );
  return invoice != null;
}
