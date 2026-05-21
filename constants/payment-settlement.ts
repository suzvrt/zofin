/**
 * Como a obrigação foi quitada operacionalmente.
 * Diferente de invoice_payment (liquidação da fatura do cartão no banco).
 */
export type PaymentSettlementType =
  | 'cash'
  | 'debit_account'
  | 'pix'
  | 'bank_transfer'
  | 'credit_card';

export const PAYMENT_SETTLEMENT_TYPES: PaymentSettlementType[] = [
  'cash',
  'debit_account',
  'pix',
  'bank_transfer',
  'credit_card',
];

export const PAYMENT_SETTLEMENT_LABELS: Record<PaymentSettlementType, string> = {
  cash: 'Dinheiro',
  debit_account: 'Débito em conta',
  pix: 'PIX',
  bank_transfer: 'Transferência',
  credit_card: 'Cartão de crédito',
};

/** Liquidação que movimenta saldo bancário no momento do pagamento da conta. */
export function affectsBankBalance(settlementType: PaymentSettlementType): boolean {
  return settlementType !== 'credit_card';
}

/** Impacto imediato no caixa (conta corrente). */
export function calculateCashImpact(settlementType: PaymentSettlementType): number {
  return affectsBankBalance(settlementType) ? 1 : 0;
}

export function formatBillPaymentLabel(
  settlementType: PaymentSettlementType | null | undefined,
  creditCardName?: string | null
): string | null {
  if (!settlementType) return null;
  if (settlementType === 'credit_card' && creditCardName) {
    return `Pago via Cartão ${creditCardName}`;
  }
  return `Pago via ${PAYMENT_SETTLEMENT_LABELS[settlementType]}`;
}
