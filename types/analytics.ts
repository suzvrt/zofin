import type { AnalyticsPeriod } from '@/services/financial/analytics';
import type { GoalProgress } from '@/types/budgeting';

/** Presets de período — preparado para custom no futuro. */
export type PeriodPresetId =
  | 'active_cycle'
  | 'last_7_days'
  | 'current_month'
  | 'last_3_months'
  | 'last_12_months';

export type PeriodPreset = {
  id: PeriodPresetId;
  label: string;
};

export type CategoryExpense = {
  categoryId: number | null;
  name: string;
  amount: number;
  percent: number;
  color: string;
};

export type SpendingDashboard = {
  period: AnalyticsPeriod;
  preset: PeriodPresetId;
  totalSpent: number;
  byCategory: CategoryExpense[];
  chartCategories: CategoryExpense[];
  topCategories: CategoryExpense[];
  goals: GoalProgress[];
  /** Metas sempre referem o mês civil atual quando o filtro não é mensal. */
  goalsReferenceCurrentMonth: boolean;
};
