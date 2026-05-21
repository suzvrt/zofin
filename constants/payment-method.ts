/** Meio de pagamento na UI — não vira tipo financeiro separado no banco. */
export type PaymentMethod = 'debit_account' | 'credit' | 'pix' | 'cash';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'debit_account',
  'credit',
  'pix',
  'cash',
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  debit_account: 'Débito / Conta',
  credit: 'Crédito',
  pix: 'PIX',
  cash: 'Dinheiro',
};

export const PAYMENT_METHOD_ICONS: Record<
  PaymentMethod,
  'account-balance-wallet' | 'credit-card' | 'qr-code-2' | 'payments'
> = {
  debit_account: 'account-balance-wallet',
  credit: 'credit-card',
  pix: 'qr-code-2',
  cash: 'payments',
};

/** Métodos que exigem seleção de conta (despesa em conta). */
export function requiresAccount(method: PaymentMethod): boolean {
  return method === 'debit_account' || method === 'pix' || method === 'cash';
}

export function requiresCreditCard(method: PaymentMethod): boolean {
  return method === 'credit';
}
