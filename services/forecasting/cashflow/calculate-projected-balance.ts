import type { FutureTransactionOccurrence } from '@/types/forecasting';

/** Saldo ao final do horizonte — apenas receitas confirmadas entram. */
export function calculateProjectedBalance(
  currentBalance: number,
  occurrences: FutureTransactionOccurrence[]
): number {
  let balance = currentBalance;

  for (const o of occurrences) {
    if (!o.countsInPessimisticProjection) continue;
    if (o.direction === 'income') {
      balance += o.amount;
    } else {
      balance -= o.amount;
    }
  }

  return balance;
}
