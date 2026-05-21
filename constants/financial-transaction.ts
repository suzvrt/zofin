/** Tipos econômicos / operacionais do ledger unificado. */
export type FinancialTransactionType =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'credit_card_purchase'
  | 'invoice_payment'
  | 'investment_yield'
  | 'investment_deposit'
  | 'investment_withdrawal';

export type TransactionRules = {
  affectsAnalytics: boolean;
  /** Movimenta saldo de conta (cash ledger). */
  affectsBalance: boolean;
};

export const TRANSACTION_RULES: Record<
  FinancialTransactionType,
  TransactionRules
> = {
  expense: { affectsAnalytics: true, affectsBalance: true },
  income: { affectsAnalytics: true, affectsBalance: true },
  transfer: { affectsAnalytics: false, affectsBalance: true },
  credit_card_purchase: { affectsAnalytics: true, affectsBalance: false },
  invoice_payment: { affectsAnalytics: false, affectsBalance: true },
  investment_yield: { affectsAnalytics: false, affectsBalance: true },
  investment_deposit: { affectsAnalytics: false, affectsBalance: true },
  investment_withdrawal: { affectsAnalytics: false, affectsBalance: true },
};

export function getTransactionRules(
  transactionType: FinancialTransactionType
): TransactionRules {
  return TRANSACTION_RULES[transactionType];
}

export function defaultAffectsAnalytics(
  transactionType: FinancialTransactionType
): boolean {
  return getTransactionRules(transactionType).affectsAnalytics;
}

/** Direção no extrato de conta (income = entrada, expense = saída). */
export function toBalanceDirection(
  transactionType: FinancialTransactionType
): 'income' | 'expense' {
  if (
    transactionType === 'income' ||
    transactionType === 'investment_yield' ||
    transactionType === 'investment_withdrawal'
  ) {
    return 'income';
  }
  return 'expense';
}

/** Gastos que aceitam categoria (metas e analytics). */
export function canCategorizeTransactionType(
  transactionType: FinancialTransactionType
): boolean {
  return (
    transactionType === 'expense' || transactionType === 'credit_card_purchase'
  );
}

export const TRANSACTION_TYPE_LABELS: Record<FinancialTransactionType, string> = {
  expense: 'Despesa',
  income: 'Receita',
  transfer: 'Transferência',
  credit_card_purchase: 'Compra no cartão',
  invoice_payment: 'Pagamento de fatura',
  investment_yield: 'Rendimento de investimento',
  investment_deposit: 'Aporte em investimento',
  investment_withdrawal: 'Resgate de investimento',
};

/** Movimentações de patrimônio — não entram em gastos/receitas de consumo. */
export function isInvestmentTransactionType(
  transactionType: FinancialTransactionType
): boolean {
  return (
    transactionType === 'investment_yield' ||
    transactionType === 'investment_deposit' ||
    transactionType === 'investment_withdrawal'
  );
}
