import { countsIncomeInPessimisticProjection } from '@/constants/projection-type';
import {
  getHorizonEndDate,
  isOnOrAfterToday,
  isWithinHorizon,
  startOfDay,
} from '@/services/forecasting/horizon';
import type { FutureTransaction, FutureTransactionOccurrence } from '@/types/forecasting';
import type { PayableItem } from '@/types/payables';

function occurrenceId(sourceId: number, dateIso: string): string {
  return `future:${sourceId}:${dateIso.slice(0, 10)}`;
}

function advanceMonthly(date: Date): Date {
  const next = new Date(date);
  const day = next.getDate();
  next.setMonth(next.getMonth() + 1);
  if (next.getDate() !== day) {
    next.setDate(0);
  }
  return next;
}

function advanceYearly(date: Date): Date {
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + 1);
  return next;
}

function toNoonIso(date: Date): string {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    12,
    0,
    0
  ).toISOString();
}

export function expandFutureTransaction(
  txn: FutureTransaction,
  horizonDays?: number
): FutureTransactionOccurrence[] {
  if (txn.status !== 'projected') return [];

  const horizonEnd = getHorizonEndDate(new Date(), horizonDays);
  const countsInPessimistic =
    txn.direction === 'expense' || countsIncomeInPessimisticProjection(txn.projectionType);

  const base: Omit<FutureTransactionOccurrence, 'id' | 'scheduledDate'> = {
    source: 'future_transaction',
    sourceId: txn.id,
    direction: txn.direction,
    projectionType: txn.projectionType,
    amount: txn.amount,
    description: txn.description,
    categoryId: txn.categoryId,
    categoryName: txn.categoryName,
    recurrence: txn.recurrence,
    countsInPessimisticProjection: countsInPessimistic,
  };

  const occurrences: FutureTransactionOccurrence[] = [];
  let cursor = startOfDay(new Date(txn.scheduledDate));

  if (!isOnOrAfterToday(txn.scheduledDate) && txn.recurrence === 'none') {
    return [];
  }

  while (cursor <= horizonEnd) {
    const iso = toNoonIso(cursor);
    if (isWithinHorizon(iso, horizonEnd) && isOnOrAfterToday(iso)) {
      occurrences.push({
        ...base,
        id: occurrenceId(txn.id, iso),
        scheduledDate: iso,
      });
    }

    if (txn.recurrence === 'none') break;
    cursor =
      txn.recurrence === 'yearly' ? advanceYearly(cursor) : advanceMonthly(cursor);
  }

  return occurrences;
}

export function payableToOccurrence(
  payable: PayableItem,
  horizonDays?: number
): FutureTransactionOccurrence | null {
  if (payable.status === 'paid' || payable.amount <= 0) return null;

  const horizonEnd = getHorizonEndDate(new Date(), horizonDays);
  if (!isWithinHorizon(payable.dueDate, horizonEnd) || !isOnOrAfterToday(payable.dueDate)) {
    return null;
  }

  return {
    id: `payable:${payable.id}`,
    source: 'payable',
    sourceId: payable.sourceId,
    direction: 'expense',
    projectionType: 'confirmed_future',
    amount: payable.amount,
    description: payable.subtitle
      ? `${payable.title} · ${payable.subtitle}`
      : payable.title,
    scheduledDate: payable.dueDate,
    categoryId: null,
    recurrence: 'none',
    countsInPessimisticProjection: true,
  };
}

export function expandAllFutureOccurrences(
  transactions: FutureTransaction[],
  payables: PayableItem[],
  horizonDays?: number
): FutureTransactionOccurrence[] {
  const fromTx = transactions.flatMap((t) => expandFutureTransaction(t, horizonDays));
  const fromPayables = payables
    .map((p) => payableToOccurrence(p, horizonDays))
    .filter((o): o is FutureTransactionOccurrence => o != null);

  return [...fromTx, ...fromPayables].sort(
    (a, b) =>
      startOfDay(new Date(a.scheduledDate)).getTime() -
      startOfDay(new Date(b.scheduledDate)).getTime()
  );
}
