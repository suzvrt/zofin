import type { AnalyticsPeriod } from '@/services/financial/analytics';
import {
  getGoalEligibleTransactions,
  getMonthlyTotalSpending,
} from '@/services/analytics-helpers/monthly-spending';
import type { EconomicTransaction } from '@/types';

/** Transações de gasto real no período (expense + credit_card_purchase). */
export function getExpensesByPeriod(period: AnalyticsPeriod): EconomicTransaction[] {
  return getGoalEligibleTransactions(period);
}

/** Total de gastos reais no período. */
export function getTotalExpensesForPeriod(period: AnalyticsPeriod): number {
  return getMonthlyTotalSpending(period);
}
