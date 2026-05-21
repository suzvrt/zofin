import type { PayableItem } from '@/types/payables';

export type SalaryCycleSettings = {
  /** Dia habitual de recebimento (1–31). */
  payDay: number;
  /** Nome opcional da receita principal (ex.: "Salário CLT"). */
  incomeLabel: string | null;
  /** Valor médio de referência quando ainda não há salário registrado no ciclo. */
  averageSalaryAmount: number | null;
};

export type SalaryCycleBounds = {
  cycleStart: string;
  cycleEnd: string;
  nextPayDate: string;
  daysRemaining: number;
  payDay: number;
};

export type SalaryCycleDashboard = {
  configured: boolean;
  settings: SalaryCycleSettings | null;
  cycle: SalaryCycleBounds | null;
  /** Último salário confirmado no ciclo (ou média configurada). */
  lastSalaryAmount: number;
  lastSalarySource: 'recorded' | 'average' | 'none';
  cycleExpenses: number;
  salaryRemaining: number;
  pendingObligationsCount: number;
  pendingObligationsTotal: number;
  availableUntilNextSalary: number;
  dailyRecommendedSpend: number;
  /** Todas as obrigações relevantes (pendentes e pagas) até o próximo salário. */
  obligationsUntilNextPay: PayableItem[];
};
