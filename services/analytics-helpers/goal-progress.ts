import {
  getCurrentMonthPeriod,
  type AnalyticsPeriod,
} from '@/services/financial/analytics';
import { getMonthlySpendingByCategory, getMonthlyTotalSpending } from '@/services/analytics-helpers/monthly-spending';
import { getCategory, getCategoryMap } from '@/services/category-services';
import { getSpendingGoals } from '@/services/budgeting-services';
import type { GoalProgress, GoalProgressStatus } from '@/types/budgeting';

const WARNING_THRESHOLD = 0.85;

function resolveStatus(percentUsed: number): GoalProgressStatus {
  if (percentUsed >= 1) return 'exceeded';
  if (percentUsed >= WARNING_THRESHOLD) return 'warning';
  return 'ok';
}

export function getGoalProgressList(
  period: AnalyticsPeriod = getCurrentMonthPeriod()
): GoalProgress[] {
  const goals = getSpendingGoals(true);
  if (goals.length === 0) return [];

  const categoryTotals = getMonthlySpendingByCategory(period);
  const globalSpent = getMonthlyTotalSpending(period);
  const categoryMap = getCategoryMap();

  return goals.map((goal) => {
    const spent =
      goal.categoryId == null
        ? globalSpent
        : categoryTotals.get(goal.categoryId) ?? 0;
    const limit = goal.monthlyLimit;
    const percentUsed = limit > 0 ? spent / limit : 0;
    const category =
      goal.categoryId != null ? categoryMap.get(goal.categoryId) ?? getCategory(goal.categoryId) : null;

    return {
      goal,
      category: category ?? null,
      spent,
      limit,
      percentUsed,
      status: resolveStatus(percentUsed),
      remaining: Math.max(0, limit - spent),
    };
  });
}
