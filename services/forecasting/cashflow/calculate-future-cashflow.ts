import type { CashFlowEvent, FutureTransactionOccurrence } from '@/types/forecasting';

/** Linha do tempo com saldo acumulado (cenário pessimista). */
export function calculateFutureCashFlowTimeline(
  currentBalance: number,
  occurrences: FutureTransactionOccurrence[]
): CashFlowEvent[] {
  let balance = currentBalance;
  const pessimistic = occurrences.filter((o) => o.countsInPessimisticProjection);

  return pessimistic.map((o) => {
    if (o.direction === 'income') {
      balance += o.amount;
    } else {
      balance -= o.amount;
    }
    return { ...o, runningBalance: balance };
  });
}

export function sumFutureIncome(occurrences: FutureTransactionOccurrence[]): {
  total: number;
  confirmed: number;
} {
  const income = occurrences.filter((o) => o.direction === 'income');
  return {
    total: income.reduce((s, o) => s + o.amount, 0),
    confirmed: income
      .filter((o) => o.countsInPessimisticProjection)
      .reduce((s, o) => s + o.amount, 0),
  };
}

export function sumFutureExpenses(occurrences: FutureTransactionOccurrence[]): number {
  return occurrences
    .filter((o) => o.direction === 'expense')
    .reduce((s, o) => s + o.amount, 0);
}
