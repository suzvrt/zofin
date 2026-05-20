/** Tipos econômicos / operacionais do ledger unificado. */
export type FinancialTransactionType =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'credit_card_purchase'
  | 'invoice_payment';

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
  return transactionType === 'income' ? 'income' : 'expense';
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
};
