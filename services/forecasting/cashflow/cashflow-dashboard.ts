import { listAllPayables, syncPayableSources } from '@/services/payables';
import { calculateCommittedBalance } from '@/services/forecasting/cashflow/calculate-committed-balance';
import {
  calculateFutureCashFlowTimeline,
  sumFutureExpenses,
  sumFutureIncome,
} from '@/services/forecasting/cashflow/calculate-future-cashflow';
import { calculateProjectedBalance } from '@/services/forecasting/cashflow/calculate-projected-balance';
import {
  calculateDaysUntilCriticalBalance,
  calculateMonthlyRemainingMargin,
  DEFAULT_CRITICAL_BALANCE,
} from '@/services/forecasting/financial-health/calculate-days-until-critical';
import { listFutureTransactions } from '@/services/forecasting/future-transactions';
import {
  clampHorizonDays,
  getHorizonEndDate,
} from '@/services/forecasting/horizon';
import { expandAllFutureOccurrences } from '@/services/forecasting/recurrence-expand';
import type { CashFlowDashboard } from '@/types/forecasting';

export function getCashFlowDashboard(horizonDays?: number): CashFlowDashboard {
  const horizon = clampHorizonDays(horizonDays);
  syncPayableSources();

  const transactions = listFutureTransactions('projected');
  const payables = listAllPayables().filter((p) => p.status !== 'paid');
  const occurrences = expandAllFutureOccurrences(transactions, payables, horizon);

  const { currentBalance, committedObligationsTotal, availableAfterCommitments } =
    calculateCommittedBalance(occurrences);

  const projectedBalancePessimistic = calculateProjectedBalance(
    currentBalance,
    occurrences
  );

  const income = sumFutureIncome(occurrences);
  const futureExpensesTotal = sumFutureExpenses(occurrences);
  const timeline = calculateFutureCashFlowTimeline(currentBalance, occurrences);

  const critical = calculateDaysUntilCriticalBalance(
    currentBalance,
    occurrences,
    DEFAULT_CRITICAL_BALANCE,
    horizon
  );
  const monthly = calculateMonthlyRemainingMargin(
    currentBalance,
    committedObligationsTotal
  );

  const horizonEnd = getHorizonEndDate(new Date(), horizon);

  return {
    currentBalance,
    committedObligationsTotal,
    availableAfterCommitments,
    futureIncomeTotal: income.total,
    futureIncomeConfirmed: income.confirmed,
    futureExpensesTotal,
    projectedBalancePessimistic,
    horizonDays: horizon,
    horizonEndDate: horizonEnd.toISOString(),
    occurrences,
    timeline,
    health: {
      criticalBalanceThreshold: DEFAULT_CRITICAL_BALANCE,
      daysUntilCriticalBalance: critical.daysUntilCriticalBalance,
      criticalBalanceMessage: critical.message,
      monthlyRemainingMargin: monthly.margin,
      monthlyRemainingMessage: monthly.message,
    },
  };
}
