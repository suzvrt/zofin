import type {
  FixedIncomeSubtype,
  InvestmentStatus,
  MaturityBehavior,
} from '@/constants/investment';

export type { FixedIncomeSubtype, InvestmentStatus, MaturityBehavior };

export type InvestmentType = 'fixed_income' | 'fii';

export type RateType = 'cdi_percent' | 'fixed_annual';

export type Investment = {
  id: number;
  name: string;
  type: InvestmentType;
  subtype: FixedIncomeSubtype | null;
  /** Capital aplicado (principal). */
  investedAmount: number;
  /** @deprecated Alias — use investedAmount. */
  initialValue: number;
  currentValue: number;
  /** Rendimento já creditado em conta (via eventos reais). */
  realizedYield: number;
  /** Valorização estimada ainda não realizada. */
  unrealizedYield: number;
  startDate: string;
  maturityDate: string | null;
  maturityBehavior: MaturityBehavior;
  defaultDestinationAccountId: number | null;
  institution: string | null;
  status: InvestmentStatus;
  notes: string | null;
  createdAt: string;
  rateType: RateType | null;
  cdiPercent: number | null;
  fixedAnnualRate: number | null;
  manualCurrentValue: number | null;
  ticker: string | null;
  quantity: number | null;
  averagePrice: number | null;
  currentQuote: number | null;
  monthlyDividend: number | null;
  estimatedReturnPct?: number;
};

export type InvestmentSnapshot = {
  id: number;
  investmentId: number;
  date: string;
  value: number;
  createdAt: string;
};

export type InvestmentDashboard = {
  totalInvested: number;
  totalInitial: number;
  totalRealizedYield: number;
  totalUnrealizedYield: number;
  returnPct: number;
  fixedIncomeTotal: number;
  fiiTotal: number;
  fiiPassiveIncomeMonthly: number;
  count: number;
  activeCount: number;
};

export type CreateFixedIncomeInput = {
  name: string;
  subtype: FixedIncomeSubtype;
  initialValue: number;
  startDate: string;
  maturityDate?: string | null;
  maturityBehavior?: MaturityBehavior;
  defaultDestinationAccountId?: number | null;
  institution?: string | null;
  rateType: RateType;
  cdiPercent?: number;
  fixedAnnualRate?: number;
  manualCurrentValue?: number | null;
  notes?: string | null;
};

export type CreateFiiInput = {
  name: string;
  ticker: string;
  quantity: number;
  averagePrice: number;
  currentQuote: number;
  startDate: string;
  monthlyDividend?: number | null;
  notes?: string | null;
};

export type RedeemInvestmentInput = {
  investmentId: number;
  destinationAccountId: number;
};
