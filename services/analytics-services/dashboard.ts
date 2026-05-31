import { getGoalProgressList } from '@/services/analytics-helpers/goal-progress';
import {
  getChartCategories,
  getExpensesByCategory,
  getTopCategories,
} from '@/services/analytics-helpers/category-breakdown';
import { getTotalExpensesForPeriod } from '@/services/analytics-helpers/expenses';
import { resolvePeriodPreset } from '@/services/analytics-helpers/period';
import { getCurrentMonthPeriod } from '@/services/financial/analytics';
import type { PeriodPresetId, SpendingDashboard } from '@/types/analytics';

/** Limites seguem o ciclo ativo; outros presets usam o período do filtro. */
function shouldGoalsUseCurrentMonth(preset: PeriodPresetId): boolean {
  return preset !== 'current_month' && preset !== 'active_cycle';
}

export function getSpendingDashboard(
  preset: PeriodPresetId,
  reference = new Date()
): SpendingDashboard {
  const period = resolvePeriodPreset(preset, reference);
  const totalSpent = getTotalExpensesForPeriod(period);
  const byCategory = getExpensesByCategory(period);
  const chartCategories = getChartCategories(period);
  const topCategories = getTopCategories(period);
  const goalsReferenceCurrentMonth = shouldGoalsUseCurrentMonth(preset);
  const goalsPeriod = goalsReferenceCurrentMonth
    ? getCurrentMonthPeriod(reference)
    : period;
  const goals = getGoalProgressList(goalsPeriod);

  return {
    period,
    preset,
    totalSpent,
    byCategory,
    chartCategories,
    topCategories,
    goals,
    goalsReferenceCurrentMonth,
  };
}

/** Alias semântico para progresso de metas. */
export function getBudgetProgress(
  preset: PeriodPresetId = 'current_month',
  reference = new Date()
) {
  const goalsReferenceCurrentMonth = shouldGoalsUseCurrentMonth(preset);
  const period = goalsReferenceCurrentMonth
    ? getCurrentMonthPeriod(reference)
    : resolvePeriodPreset(preset, reference);
  return getGoalProgressList(period);
}
