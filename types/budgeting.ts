import type { Category } from '@/types/categories';

export type SpendingGoal = {
  id: number;
  categoryId: number | null;
  monthlyLimit: number;
  active: boolean;
  createdAt: string;
  categoryName?: string;
};

export type SpendingGoalInput = {
  categoryId?: number | null;
  monthlyLimit: number;
  active?: boolean;
};

export type GoalProgressStatus = 'ok' | 'warning' | 'exceeded';

export type GoalProgress = {
  goal: SpendingGoal;
  category: Category | null;
  spent: number;
  limit: number;
  percentUsed: number;
  status: GoalProgressStatus;
  remaining: number;
};

/** A = economizar X/mês · B = gastar no máximo X/mês em consumo variável */
export type BudgetPlanMode = 'savings_goal' | 'variable_cap';

export type MonthlyBudgetPlan = {
  mode: BudgetPlanMode;
  monthlyIncome: number;
  fixedExpenses: number;
  /** Meta de economia (modo A) ou teto de consumo variável (modo B) */
  targetAmount: number;
  /** Usa receitas reais do mês em vez de monthlyIncome */
  useActualIncome: boolean;
  active: boolean;
  updatedAt: string;
};

export type MonthlyBudgetPlanInput = {
  mode: BudgetPlanMode;
  monthlyIncome: number;
  fixedExpenses: number;
  targetAmount: number;
  useActualIncome?: boolean;
  active?: boolean;
};

export type SpendingPaceStatus =
  | 'comfortable'
  | 'on_track'
  | 'above_pace'
  | 'over_budget';

export type DynamicBudgetSnapshot = {
  plan: MonthlyBudgetPlan;
  /** Receita efetiva usada no cálculo */
  effectiveIncome: number;
  /** Orçamento variável total do mês (após fixos e meta) */
  variableBudgetTotal: number;
  spentThisMonth: number;
  spentToday: number;
  remainingMonthlyBudget: number;
  dynamicDailyBudget: number;
  daysRemaining: number;
  daysElapsed: number;
  daysInMonth: number;
  idealDailyPace: number;
  actualDailyPace: number;
  percentUsed: number;
  paceStatus: SpendingPaceStatus;
  paceMessage: string;
};
