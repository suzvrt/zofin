/** Projeções financeiras — separadas do ledger real e dos analytics. */

export type ProjectionType =
  | 'confirmed_future'
  | 'predicted_future'
  | 'uncertain_future'
  | 'recurring_projection';

export type FutureTransactionDirection = 'income' | 'expense';

export type FutureRecurrence = 'none' | 'monthly' | 'yearly';

export type FutureTransactionStatus = 'projected' | 'realized' | 'cancelled';

export type FutureTransaction = {
  id: number;
  direction: FutureTransactionDirection;
  projectionType: ProjectionType;
  amount: number;
  description: string;
  scheduledDate: string;
  categoryId: number | null;
  categoryName?: string;
  recurrence: FutureRecurrence;
  status: FutureTransactionStatus;
  accountId: number | null;
  createdAt: string;
};

export type FutureTransactionInput = {
  direction: FutureTransactionDirection;
  projectionType: ProjectionType;
  amount: number;
  description: string;
  scheduledDate: string;
  categoryId?: number | null;
  recurrence?: FutureRecurrence;
  accountId?: number | null;
};

/** Ocorrência expandida (recorrência) dentro do horizonte. */
export type FutureTransactionOccurrence = {
  /** Chave estável para listas: `future:{id}:{date}` ou `payable:{id}` */
  id: string;
  source: 'future_transaction' | 'payable';
  sourceId: number;
  direction: FutureTransactionDirection;
  projectionType: ProjectionType;
  amount: number;
  description: string;
  scheduledDate: string;
  categoryId: number | null;
  categoryName?: string;
  recurrence: FutureRecurrence;
  /** Conta no saldo projetado pessimista */
  countsInPessimisticProjection: boolean;
};

export type CashFlowEvent = FutureTransactionOccurrence & {
  runningBalance?: number;
};

export type CashFlowSummary = {
  currentBalance: number;
  committedObligationsTotal: number;
  availableAfterCommitments: number;
  futureIncomeTotal: number;
  futureIncomeConfirmed: number;
  futureExpensesTotal: number;
  projectedBalancePessimistic: number;
  horizonDays: number;
  horizonEndDate: string;
};

export type FinancialHealthIndicators = {
  criticalBalanceThreshold: number;
  daysUntilCriticalBalance: number | null;
  criticalBalanceMessage: string | null;
  monthlyRemainingMargin: number | null;
  monthlyRemainingMessage: string | null;
};

export type CashFlowDashboard = CashFlowSummary & {
  occurrences: FutureTransactionOccurrence[];
  timeline: CashFlowEvent[];
  health: FinancialHealthIndicators;
};
