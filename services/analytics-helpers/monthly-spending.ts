import type { AnalyticsPeriod } from '@/services/financial/analytics';
import { getGoalTransactions } from '@/services/financial/analytics';
import { resolveAnalyticsCategoryId } from '@/services/analytics-helpers/category-others';
import { filterForGoals } from '@/services/financial/filters';
import type { EconomicTransaction } from '@/types';

/** Gastos válidos para metas e categorização (expense + credit_card_purchase). */
export function getGoalEligibleTransactions(
  period?: AnalyticsPeriod
): EconomicTransaction[] {
  return getGoalTransactions(period);
}

export function getMonthlyTotalSpending(period: AnalyticsPeriod): number {
  return getGoalEligibleTransactions(period).reduce((sum, t) => sum + t.amount, 0);
}

export function getMonthlySpendingByCategory(
  period: AnalyticsPeriod
): Map<number | null, number> {
  const totals = new Map<number | null, number>();
  for (const txn of getGoalEligibleTransactions(period)) {
    const key = resolveAnalyticsCategoryId(txn.categoryId);
    totals.set(key, (totals.get(key) ?? 0) + txn.amount);
  }
  return totals;
}

export function getUncategorizedMonthlySpending(period: AnalyticsPeriod): number {
  return getGoalEligibleTransactions(period)
    .filter((t) => t.categoryId == null)
    .reduce((sum, t) => sum + t.amount, 0);
}

export function sumGoalEligibleAmount(items: EconomicTransaction[]): number {
  return filterForGoals(items).reduce((sum, t) => sum + t.amount, 0);
}
