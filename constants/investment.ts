/** Comportamento ao atingir a data de vencimento. */
export type MaturityBehavior = 'auto_credit' | 'manual_redemption';

export type InvestmentStatus = 'active' | 'matured' | 'redeemed';

/** Subtipos de renda fixa — produto continua como fixed_income. */
export type FixedIncomeSubtype =
  | 'cdb'
  | 'savings'
  | 'daily_liquidity'
  | 'post_fixed';

export const MATURITY_BEHAVIOR_LABELS: Record<MaturityBehavior, string> = {
  auto_credit: 'Creditar na conta ao vencer',
  manual_redemption: 'Resgate manual',
};

export const INVESTMENT_STATUS_LABELS: Record<InvestmentStatus, string> = {
  active: 'Ativo',
  matured: 'Vencido',
  redeemed: 'Resgatado',
};

export const FIXED_INCOME_SUBTYPE_LABELS: Record<FixedIncomeSubtype, string> = {
  cdb: 'CDB',
  savings: 'Caixinha',
  daily_liquidity: 'Liquidez diária',
  post_fixed: 'Pós-fixado',
};
