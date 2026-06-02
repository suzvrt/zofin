import type { AnalyticsPeriod } from '@/services/financial/analytics';
import { getGoalTransactions } from '@/services/financial/analytics';
import {
  buildCategoryExpensesFromTotals,
  groupWithOthers,
  MAX_CHART_CATEGORIES,
  MAX_TOP_CATEGORIES,
} from '@/services/analytics-helpers/category-breakdown';
import { resolveAnalyticsCategoryId } from '@/services/analytics-helpers/category-others';
import type { CategoryExpense } from '@/types/analytics';

export type SpendingAggregates = {
  totalSpent: number;
  byCategory: CategoryExpense[];
  chartCategories: CategoryExpense[];
  topCategories: CategoryExpense[];
};

/** Uma passagem sobre o ledger filtrado — deriva totais e categorias. */
export function getSpendingAggregatesForPeriod(period: AnalyticsPeriod): SpendingAggregates {
  const items = getGoalTransactions(period);
  const totals = new Map<number | null, number>();
  let totalSpent = 0;

  for (const txn of items) {
    totalSpent += txn.amount;
    const key = resolveAnalyticsCategoryId(txn.categoryId);
    totals.set(key, (totals.get(key) ?? 0) + txn.amount);
  }

  const byCategory = buildCategoryExpensesFromTotals(totals, totalSpent);

  return {
    totalSpent,
    byCategory,
    chartCategories: groupWithOthers(byCategory, MAX_CHART_CATEGORIES),
    topCategories: byCategory.slice(0, MAX_TOP_CATEGORIES),
  };
}
