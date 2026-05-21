export {
  createFutureTransaction,
  cancelFutureTransaction,
  deleteFutureTransaction,
  getFutureTransaction,
  listFutureTransactions,
  updateFutureTransaction,
} from '@/services/forecasting/future-transactions';

export { getCashFlowDashboard } from '@/services/forecasting/cashflow/cashflow-dashboard';
export { calculateCommittedBalance } from '@/services/forecasting/cashflow/calculate-committed-balance';
export { calculateProjectedBalance } from '@/services/forecasting/cashflow/calculate-projected-balance';
export {
  calculateFutureCashFlowTimeline,
  sumFutureExpenses,
  sumFutureIncome,
} from '@/services/forecasting/cashflow/calculate-future-cashflow';
export {
  calculateDaysUntilCriticalBalance,
  calculateMonthlyRemainingMargin,
  DEFAULT_CRITICAL_BALANCE,
} from '@/services/forecasting/financial-health/calculate-days-until-critical';

export {
  DEFAULT_PROJECTION_HORIZON_DAYS,
  MAX_PROJECTION_HORIZON_DAYS,
  clampHorizonDays,
} from '@/services/forecasting/horizon';
