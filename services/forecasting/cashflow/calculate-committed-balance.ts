import { getTotalBalance } from '@/services/accounts';
import type { FutureTransactionOccurrence } from '@/types/forecasting';

export type CommittedBalanceResult = {
  currentBalance: number;
  committedObligationsTotal: number;
  availableAfterCommitments: number;
};

/** Saldo real menos obrigações futuras no horizonte (conservador). */
export function calculateCommittedBalance(
  occurrences: FutureTransactionOccurrence[]
): CommittedBalanceResult {
  const currentBalance = getTotalBalance();

  const committedObligationsTotal = occurrences
    .filter((o) => o.direction === 'expense')
    .reduce((sum, o) => sum + o.amount, 0);

  const availableAfterCommitments = currentBalance - committedObligationsTotal;

  return {
    currentBalance,
    committedObligationsTotal,
    availableAfterCommitments,
  };
}
