import { getSalaryCycleSettings } from '@/services/financial-settings';
import { getCycleExpensesTotal } from '@/services/salary-cycle/cycle-expenses';
import { getLastSalaryInCycle } from '@/services/salary-cycle/cycle-income';
import {
  getObligationsChecklistBeforeNextPay,
  getPendingObligationsBeforeNextPay,
} from '@/services/salary-cycle/cycle-obligations';
import { resolveSalaryCycle } from '@/services/salary-cycle/resolve-cycle';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';

export function getSalaryCycleDashboard(
  reference = new Date()
): SalaryCycleDashboard {
  const settings = getSalaryCycleSettings();

  if (!settings) {
    return {
      configured: false,
      settings: null,
      cycle: null,
      lastSalaryAmount: 0,
      lastSalarySource: 'none',
      cycleExpenses: 0,
      salaryRemaining: 0,
      pendingObligationsCount: 0,
      pendingObligationsTotal: 0,
      availableUntilNextSalary: 0,
      dailyRecommendedSpend: 0,
      obligationsUntilNextPay: [],
    };
  }

  const cycle = resolveSalaryCycle(settings.payDay, reference);
  const period = { start: cycle.cycleStart, end: cycle.cycleEnd };

  const salary = getLastSalaryInCycle(period, settings.averageSalaryAmount);
  const cycleExpenses = getCycleExpensesTotal(period);
  const salaryRemaining = Math.max(0, salary.amount - cycleExpenses);

  const { items: pendingBills, total: pendingObligationsTotal } =
    getPendingObligationsBeforeNextPay(cycle.nextPayDate, period);

  const availableUntilNextSalary = salaryRemaining - pendingObligationsTotal;
  const dailyRecommendedSpend =
    availableUntilNextSalary / Math.max(1, cycle.daysRemaining);

  const obligationsUntilNextPay = getObligationsChecklistBeforeNextPay(cycle.nextPayDate);

  return {
    configured: true,
    settings,
    cycle,
    lastSalaryAmount: salary.amount,
    lastSalarySource: salary.source,
    cycleExpenses,
    salaryRemaining,
    pendingObligationsCount: pendingBills.length,
    pendingObligationsTotal,
    availableUntilNextSalary,
    dailyRecommendedSpend,
    obligationsUntilNextPay,
  };
}
