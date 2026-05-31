import { getCycleSavingsGoal, getFinancialCycleSettings } from '@/services/financial-settings';
import { getCycleExpensesTotal } from '@/services/salary-cycle/cycle-expenses';
import { getLastSalaryInCycle } from '@/services/salary-cycle/cycle-income';
import {
  getObligationsChecklistBeforeNextPay,
  getPendingObligationsBeforeNextPay,
} from '@/services/salary-cycle/cycle-obligations';
import {
  getCycleTypeLabel,
  resolveFinancialCycle,
} from '@/services/financial-cycle/resolve-cycle';
import type { FinancialCycleDashboard } from '@/types/financial-cycle';

export function getFinancialCycleDashboard(
  reference = new Date()
): FinancialCycleDashboard {
  const settings = getFinancialCycleSettings();
  const savingsGoalReserved = getCycleSavingsGoal();

  if (!settings) {
    return {
      configured: false,
      settings: null,
      cycle: null,
      cycleLabel: '',
      lastIncomeAmount: 0,
      lastIncomeSource: 'none',
      cycleExpenses: 0,
      incomeRemaining: 0,
      pendingObligationsCount: 0,
      pendingObligationsTotal: 0,
      availableToSpend: 0,
      dailyRecommendedSpend: 0,
      obligationsUntilNextCycle: [],
      savingsGoalReserved,
    };
  }

  const cycle = resolveFinancialCycle(settings, reference);
  if (!cycle) {
    return {
      configured: false,
      settings,
      cycle: null,
      cycleLabel: getCycleTypeLabel(settings.cycleType),
      lastIncomeAmount: 0,
      lastIncomeSource: 'none',
      cycleExpenses: 0,
      incomeRemaining: 0,
      pendingObligationsCount: 0,
      pendingObligationsTotal: 0,
      availableToSpend: 0,
      dailyRecommendedSpend: 0,
      obligationsUntilNextCycle: [],
      savingsGoalReserved,
    };
  }

  const period = { start: cycle.cycleStart, end: cycle.cycleEnd };
  const income = getLastSalaryInCycle(period, settings.averageIncomeAmount);
  const cycleExpenses = getCycleExpensesTotal(period);
  const incomeRemaining = Math.max(0, income.amount - cycleExpenses);

  const { items: pendingBills, total: pendingObligationsTotal } =
    getPendingObligationsBeforeNextPay(cycle.nextCycleDate, period);

  const availableToSpend =
    incomeRemaining - pendingObligationsTotal - savingsGoalReserved;
  const dailyRecommendedSpend =
    Math.max(0, availableToSpend) / Math.max(1, cycle.daysRemaining);

  const obligationsUntilNextCycle = getObligationsChecklistBeforeNextPay(
    cycle.nextCycleDate,
    period
  );

  return {
    configured: true,
    settings,
    cycle,
    cycleLabel: getCycleTypeLabel(settings.cycleType),
    lastIncomeAmount: income.amount,
    lastIncomeSource: income.source,
    cycleExpenses,
    incomeRemaining,
    pendingObligationsCount: pendingBills.length,
    pendingObligationsTotal,
    availableToSpend,
    dailyRecommendedSpend,
    obligationsUntilNextCycle,
    savingsGoalReserved,
  };
}
