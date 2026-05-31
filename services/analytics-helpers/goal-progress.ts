import {
  getCurrentMonthPeriod,
  type AnalyticsPeriod,
} from '@/services/financial/analytics';
import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getMonthlySpendingByCategory, getMonthlyTotalSpending } from '@/services/analytics-helpers/monthly-spending';
import { getCategory, getCategoryMap } from '@/services/category-services';
import { getSpendingGoals } from '@/services/budgeting-services/spending-goals';
import type { GoalProgress, GoalProgressStatus } from '@/types/budgeting';

const WARNING_THRESHOLD = 0.85;

function resolveStatus(percentUsed: number): GoalProgressStatus {
  if (percentUsed >= 1) return 'exceeded';
  if (percentUsed >= WARNING_THRESHOLD) return 'warning';
  return 'ok';
}

/** Período ativo do plano (ciclo configurado) ou mês civil. */
export function getActiveGoalPeriod(reference = new Date()): AnalyticsPeriod {
  const dash = getFinancialCycleDashboard(reference);
  if (dash.configured && dash.cycle) {
    return { start: dash.cycle.cycleStart, end: dash.cycle.cycleEnd };
  }
  return getCurrentMonthPeriod(reference);
}

export function getGoalProgressList(
  period: AnalyticsPeriod = getActiveGoalPeriod()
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
