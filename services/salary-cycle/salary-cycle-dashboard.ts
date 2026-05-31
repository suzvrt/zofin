import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getSalaryCycleSettings } from '@/services/financial-settings';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';

/** @deprecated Prefer getFinancialCycleDashboard — maps unified cycle to legacy shape. */
export function getSalaryCycleDashboard(
  reference = new Date()
): SalaryCycleDashboard {
  const dash = getFinancialCycleDashboard(reference);
  const legacySettings = getSalaryCycleSettings();

  if (!dash.configured || !dash.cycle || !legacySettings) {
    return {
      configured: dash.configured && legacySettings != null,
      settings: legacySettings,
      cycle:
        dash.cycle && legacySettings
          ? {
              cycleStart: dash.cycle.cycleStart,
              cycleEnd: dash.cycle.cycleEnd,
              nextPayDate: dash.cycle.nextCycleDate,
              daysRemaining: dash.cycle.daysRemaining,
              payDay: legacySettings.payDay,
            }
          : null,
      lastSalaryAmount: dash.lastIncomeAmount,
      lastSalarySource: dash.lastIncomeSource,
      cycleExpenses: dash.cycleExpenses,
      salaryRemaining: dash.incomeRemaining,
      pendingObligationsCount: dash.pendingObligationsCount,
      pendingObligationsTotal: dash.pendingObligationsTotal,
      availableUntilNextSalary: dash.availableToSpend + dash.savingsGoalReserved,
      dailyRecommendedSpend: dash.dailyRecommendedSpend,
      obligationsUntilNextPay: dash.obligationsUntilNextCycle,
    };
  }

  return {
    configured: true,
    settings: legacySettings,
    cycle: {
      cycleStart: dash.cycle.cycleStart,
      cycleEnd: dash.cycle.cycleEnd,
      nextPayDate: dash.cycle.nextCycleDate,
      daysRemaining: dash.cycle.daysRemaining,
      payDay: legacySettings.payDay,
    },
    lastSalaryAmount: dash.lastIncomeAmount,
    lastSalarySource: dash.lastIncomeSource,
    cycleExpenses: dash.cycleExpenses,
    salaryRemaining: dash.incomeRemaining,
    pendingObligationsCount: dash.pendingObligationsCount,
    pendingObligationsTotal: dash.pendingObligationsTotal,
    availableUntilNextSalary: dash.availableToSpend + dash.savingsGoalReserved,
    dailyRecommendedSpend: dash.dailyRecommendedSpend,
    obligationsUntilNextPay: dash.obligationsUntilNextCycle,
  };
}
