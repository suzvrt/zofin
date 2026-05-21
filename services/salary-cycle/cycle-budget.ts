import {
  calculateDynamicDailyBudget,
  calculateSpendingPace,
} from '@/services/budgeting-helpers';
import { isToday } from '@/services/budgeting-helpers/month-dates';
import { getCycleSavingsGoal } from '@/services/financial-settings';
import { getGoalEligibleTransactions } from '@/services/analytics-helpers';
import { getSalaryCycleDashboard } from '@/services/salary-cycle/salary-cycle-dashboard';
import { getCycleCalendar } from '@/services/salary-cycle/cycle-calendar';
import type { DynamicBudgetSnapshot } from '@/types/budgeting';

function cyclePaceMessage(message: string): string {
  return message
    .replace(/do mês/g, 'do ciclo')
    .replace(/no mês/g, 'no ciclo')
    .replace(/este mês/g, 'este ciclo');
}

/**
 * Ritmo de gastos alinhado ao "Disponível até o próximo salário":
 * gastos do ciclo (incl. cartão por competência) e obrigações líquidas (sem duplicar fatura).
 */
export function getCycleBudgetSnapshot(
  reference = new Date()
): DynamicBudgetSnapshot | null {
  const dash = getSalaryCycleDashboard(reference);
  if (!dash.configured || !dash.cycle) return null;

  const { cycle } = dash;
  const period = { start: cycle.cycleStart, end: cycle.cycleEnd };
  const savingsGoal = getCycleSavingsGoal();
  const calendar = getCycleCalendar(
    cycle.cycleStart,
    cycle.cycleEnd,
    cycle.nextPayDate,
    reference
  );

  const spentThisMonth = dash.cycleExpenses;
  const spentToday = getGoalEligibleTransactions(period)
    .filter((t) => isToday(t.date, reference))
    .reduce((sum, t) => sum + t.amount, 0);

  /** Teto de consumo no ciclo (antes de qualquer gasto). */
  const variableBudgetTotal = Math.max(
    0,
    dash.lastSalaryAmount - dash.pendingObligationsTotal - savingsGoal
  );

  /** Mesma base do disponível na Home, menos economia reservada. */
  const remainingMonthlyBudget = Math.max(
    0,
    dash.availableUntilNextSalary - savingsGoal
  );

  const dynamicDailyBudget = calculateDynamicDailyBudget(
    remainingMonthlyBudget,
    calendar.daysRemaining
  );

  const percentUsed =
    variableBudgetTotal > 0
      ? Math.min(spentThisMonth / variableBudgetTotal, 2)
      : spentThisMonth > 0
        ? 1
        : 0;

  const pace = calculateSpendingPace({
    variableBudgetTotal,
    spentThisMonth,
    daysInMonth: calendar.daysInMonth,
    daysElapsed: calendar.daysElapsed,
  });

  const plan = {
    mode: 'savings_goal' as const,
    monthlyIncome: dash.lastSalaryAmount,
    fixedExpenses: dash.pendingObligationsTotal,
    targetAmount: savingsGoal,
    useActualIncome: dash.lastSalarySource === 'recorded',
    active: true,
    updatedAt: new Date().toISOString(),
  };

  return {
    plan,
    effectiveIncome: dash.lastSalaryAmount,
    variableBudgetTotal,
    spentThisMonth,
    spentToday,
    remainingMonthlyBudget,
    dynamicDailyBudget,
    daysRemaining: calendar.daysRemaining,
    daysElapsed: calendar.daysElapsed,
    daysInMonth: calendar.daysInMonth,
    percentUsed,
    ...pace,
    paceMessage: cyclePaceMessage(pace.paceMessage),
  };
}
