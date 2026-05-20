import type {
  BudgetPlanMode,
  MonthlyBudgetPlan,
  SpendingPaceStatus,
} from '@/types/budgeting';
import type { MonthCalendar } from '@/services/budgeting-helpers/month-dates';

/**
 * Orçamento variável disponível no mês.
 * Modo economia: receita − fixos − meta de economia.
 * Modo teto: valor informado diretamente.
 */
export function calculateMonthlyAvailableBudget(
  plan: Pick<MonthlyBudgetPlan, 'mode' | 'targetAmount'>,
  effectiveIncome: number,
  fixedExpenses: number
): number {
  if (plan.mode === 'variable_cap') {
    return Math.max(0, plan.targetAmount);
  }
  return Math.max(0, effectiveIncome - fixedExpenses - plan.targetAmount);
}

export function calculateRemainingMonthlyBudget(
  variableBudgetTotal: number,
  spentThisMonth: number
): number {
  return variableBudgetTotal - spentThisMonth;
}

export function calculateDynamicDailyBudget(
  remainingMonthlyBudget: number,
  daysRemaining: number
): number {
  if (daysRemaining <= 0) return 0;
  return Math.max(0, remainingMonthlyBudget / daysRemaining);
}

export type SpendingPaceInput = {
  variableBudgetTotal: number;
  spentThisMonth: number;
  daysInMonth: number;
  daysElapsed: number;
};

export function calculateSpendingPace({
  variableBudgetTotal,
  spentThisMonth,
  daysInMonth,
  daysElapsed,
}: SpendingPaceInput): {
  idealDailyPace: number;
  actualDailyPace: number;
  paceStatus: SpendingPaceStatus;
  paceMessage: string;
} {
  const idealDailyPace =
    daysInMonth > 0 ? variableBudgetTotal / daysInMonth : 0;
  const elapsed = Math.max(1, daysElapsed);
  const actualDailyPace = spentThisMonth / elapsed;

  let paceStatus: SpendingPaceStatus;
  let paceMessage: string;

  if (variableBudgetTotal <= 0) {
    paceStatus = spentThisMonth > 0 ? 'over_budget' : 'on_track';
    paceMessage =
      spentThisMonth > 0
        ? 'Seus gastos variáveis ultrapassaram o planejamento do mês.'
        : 'Seu consumo está dentro do planejado.';
  } else if (spentThisMonth > variableBudgetTotal) {
    paceStatus = 'over_budget';
    paceMessage = 'Seus gastos variáveis ultrapassaram o planejamento do mês.';
  } else {
    const paceRatio =
      idealDailyPace > 0 ? actualDailyPace / idealDailyPace : 0;

    if (paceRatio <= 0.85) {
      paceStatus = 'comfortable';
      paceMessage = 'Você ainda possui margem confortável para este mês.';
    } else if (paceRatio <= 1.1) {
      paceStatus = 'on_track';
      paceMessage = 'Seu consumo está dentro do planejado.';
    } else {
      paceStatus = 'above_pace';
      paceMessage = 'Você está acima do ritmo ideal de gastos.';
    }
  }

  return { idealDailyPace, actualDailyPace, paceStatus, paceMessage };
}

export function resolveEffectiveIncome(
  plan: Pick<MonthlyBudgetPlan, 'monthlyIncome' | 'useActualIncome'>,
  actualIncome: number
): number {
  if (plan.useActualIncome && actualIncome > 0) {
    return actualIncome;
  }
  return plan.monthlyIncome;
}

export function buildBudgetSnapshot(
  plan: MonthlyBudgetPlan,
  effectiveIncome: number,
  spentThisMonth: number,
  spentToday: number,
  calendar: MonthCalendar
) {
  const variableBudgetTotal = calculateMonthlyAvailableBudget(
    plan,
    effectiveIncome,
    plan.fixedExpenses
  );
  const remainingMonthlyBudget = calculateRemainingMonthlyBudget(
    variableBudgetTotal,
    spentThisMonth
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

  return {
    plan,
    effectiveIncome,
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
  };
}

export function getModeLabel(mode: BudgetPlanMode): string {
  return mode === 'savings_goal' ? 'Meta de economia' : 'Teto de consumo';
}
