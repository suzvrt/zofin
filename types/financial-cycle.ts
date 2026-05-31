import type { PayableItem } from '@/types/payables';

export type FinancialCycleType = 'salary' | 'calendar' | 'custom';

export type FinancialCycleSettings = {
  cycleType: FinancialCycleType;
  /** Dia de recebimento (1–31) — ciclo salarial. */
  payDay: number | null;
  /** Nome da receita principal. */
  incomeLabel: string | null;
  /** Valor médio quando não há receita registrada no ciclo. */
  averageIncomeAmount: number | null;
  /** Início do ciclo personalizado (YYYY-MM-DD). */
  customCycleStart: string | null;
  /** Fim do ciclo personalizado (YYYY-MM-DD). */
  customCycleEnd: string | null;
};

export type FinancialCycleBounds = {
  cycleStart: string;
  cycleEnd: string;
  /** Próximo marco do ciclo (ex.: próximo salário ou 1º do mês seguinte). */
  nextCycleDate: string;
  daysRemaining: number;
  cycleType: FinancialCycleType;
};

export type FinancialCycleDashboard = {
  configured: boolean;
  settings: FinancialCycleSettings | null;
  cycle: FinancialCycleBounds | null;
  cycleLabel: string;
  lastIncomeAmount: number;
  lastIncomeSource: 'recorded' | 'average' | 'none';
  cycleExpenses: number;
  incomeRemaining: number;
  pendingObligationsCount: number;
  pendingObligationsTotal: number;
  /** Disponível planejado para gastar no ciclo. */
  availableToSpend: number;
  dailyRecommendedSpend: number;
  obligationsUntilNextCycle: PayableItem[];
  savingsGoalReserved: number;
};
