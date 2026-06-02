import type { FinancialTransactionType } from '@/constants/financial-transaction';
import type { IncomeType } from '@/constants/income-type';

export type { FinancialTransactionType };
export type { IncomeType };

export type AccountType = 'transactional' | 'yield_account';

export type YieldType = 'cdi_percent' | 'fixed_annual';

export type Account = {
  id: number;
  name: string;
  initialBalance: number;
  currentBalance: number;
  createdAt: string;
  accountType: AccountType;
  yieldEnabled: boolean;
  yieldType: YieldType | null;
  percentageOfCDI: number | null;
  fixedAnnualRate: number | null;
  estimatedDailyYield?: number;
  estimatedMonthlyYield?: number;
};

export type AccountInput = {
  name: string;
  initialBalance: number;
  accountType: AccountType;
  yieldType?: YieldType | null;
  percentageOfCDI?: number | null;
  fixedAnnualRate?: number | null;
};

/** Direção no extrato de conta (saldo). */
export type BalanceDirection = 'income' | 'expense';

/** @deprecated Use BalanceDirection — mantido para formulários manuais. */
export type TransactionType = BalanceDirection;

export type Transaction = {
  id: number;
  accountId: number;
  accountName?: string;
  type: BalanceDirection;
  transactionType: FinancialTransactionType;
  affectsAnalytics: boolean;
  amount: number;
  description: string;
  createdAt: string;
  categoryId?: number | null;
  categoryName?: string;
  /** Liga as duas pernas de uma transferência entre contas. */
  transferGroupId?: string | null;
  /** Classificação quando transactionType é income. */
  incomeType?: IncomeType | null;
  /** Investimento de origem (dividendo, rendimento, etc.). */
  investmentId?: number | null;
  investmentName?: string;
};

/** Evento unificado para analytics, metas e categorias (futuro). */
export type EconomicTransaction = {
  id: string;
  source: 'account' | 'credit_card';
  sourceId: number;
  transactionType: FinancialTransactionType;
  /** Direção no extrato (conta). Necessário para transferências e exibição correta. */
  balanceDirection?: BalanceDirection;
  affectsAnalytics: boolean;
  amount: number;
  description: string;
  date: string;
  accountId?: number;
  accountName?: string;
  creditCardId?: number;
  categoryId?: number | null;
  categoryName?: string;
  incomeType?: IncomeType | null;
  investmentId?: number | null;
  /** Parcela no cartão (quando source é credit_card). */
  installmentNumber?: number;
  totalInstallments?: number;
};

export type CreditCard = {
  id: number;
  name: string;
  brand: string | null;
  creditLimit: number;
  accountId: number;
  accountName?: string;
  closingDay: number;
  dueDay: number;
  color: string | null;
  active: boolean;
  createdAt: string;
  usedLimit?: number;
};

export type InvoiceStatus = 'open' | 'closed' | 'paid';

export type Invoice = {
  id: number;
  creditCardId: number;
  competence: string;
  status: InvoiceStatus;
  dueDate: string;
  paidAt: string | null;
  paymentTransactionId: number | null;
  /** Total já liquidado em conta (pagamentos parciais acumulados). */
  amountPaid?: number;
  createdAt: string;
  totalAmount?: number;
  /** Saldo em aberto (total das compras − amountPaid). */
  balanceDue?: number;
  displayStatus?: InvoiceStatus;
};

export type {
  Investment,
  InvestmentDashboard,
  InvestmentSnapshot,
  InvestmentType,
  RateType,
  RedeemInvestmentInput,
} from '@/types/investments';

export type {
  FixedIncomeSubtype,
  InvestmentStatus,
  MaturityBehavior,
} from '@/constants/investment';

export type {
  RecurringBillType,
  RecurrenceType,
  RecurringBillInstanceStatus,
  RecurringBillTemplate,
  RecurringBillTemplateInput,
  RecurringBillInstance,
  RecurringBillsDashboard,
} from '@/types/recurring-bills';

export type {
  PayableItem,
  PayableSourceType,
  PayableStatus,
  PayablesDashboard,
} from '@/types/payables';

export type CreditTransaction = {
  id: number;
  creditCardId: number;
  invoiceId: number;
  description: string;
  amount: number;
  purchaseDate: string;
  installmentGroupId: string;
  installmentNumber: number;
  totalInstallments: number;
  notes: string | null;
  createdAt: string;
  competence?: string;
  categoryId?: number | null;
  categoryName?: string;
  /** Compra criada por importação de fatura CSV. */
  createdByStatementImport?: boolean;
};

export type { Category, CategoryIcon, CategoryInput } from '@/types/categories';
export type {
  BudgetPlanMode,
  DynamicBudgetSnapshot,
  GoalProgress,
  GoalProgressStatus,
  MonthlyBudgetPlan,
  MonthlyBudgetPlanInput,
  SpendingGoal,
  SpendingGoalInput,
  SpendingPaceStatus,
} from '@/types/budgeting';

export type {
  CategoryExpense,
  PeriodPreset,
  PeriodPresetId,
  SpendingDashboard,
} from '@/types/analytics';

export type {
  SalaryCycleBounds,
  SalaryCycleDashboard,
  SalaryCycleSettings,
} from '@/types/salary-cycle';

export type {
  FinancialCycleBounds,
  FinancialCycleDashboard,
  FinancialCycleSettings,
  FinancialCycleType,
} from '@/types/financial-cycle';

export type {
  CashFlowDashboard,
  CashFlowEvent,
  CashFlowSummary,
  FinancialHealthIndicators,
  FutureRecurrence,
  FutureTransaction,
  FutureTransactionDirection,
  FutureTransactionInput,
  FutureTransactionOccurrence,
  FutureTransactionStatus,
  ProjectionType,
} from '@/types/forecasting';
