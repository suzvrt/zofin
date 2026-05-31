import {
  buildBudgetSnapshot,
  getActualMonthlyIncome,
  getMonthCalendar,
  isToday,
  resolveEffectiveIncome,
} from '@/services/budgeting-helpers';
import { getActiveMonthlyBudgetPlan } from '@/services/budgeting-services/monthly-budget-plan';
import { getGoalEligibleTransactions } from '@/services/analytics-helpers/monthly-spending';
import { getCurrentMonthPeriod } from '@/services/financial/analytics';
import type { DynamicBudgetSnapshot } from '@/types/budgeting';

export function getDynamicBudgetSnapshot(
  reference = new Date()
): DynamicBudgetSnapshot | null {
  const plan = getActiveMonthlyBudgetPlan();
  if (!plan) return null;

  const period = getCurrentMonthPeriod(reference);
  const calendar = getMonthCalendar(reference);
  const transactions = getGoalEligibleTransactions(period);

  const spentThisMonth = transactions.reduce((sum, t) => sum + t.amount, 0);
  const spentToday = transactions
    .filter((t) => isToday(t.date, reference))
    .reduce((sum, t) => sum + t.amount, 0);

  const actualIncome = getActualMonthlyIncome(period);
  const effectiveIncome = resolveEffectiveIncome(plan, actualIncome);

  return buildBudgetSnapshot(
    plan,
    effectiveIncome,
    spentThisMonth,
    spentToday,
    calendar
  );
}
