import {
  requiresAccount,
  requiresCreditCard,
  type PaymentMethod,
} from '@/constants/payment-method';

/** Identifies mutually exclusive mode blocks that share one layout region. */
export type TransactionFormSlotKey =
  | 'transfer'
  | 'income'
  | 'expense-account'
  | 'expense-credit';

export type TransactionSheetMode = 'expense' | 'income' | 'transfer';

export function getTransactionFormSlotKey(
  mode: TransactionSheetMode,
  paymentMethod: PaymentMethod
): TransactionFormSlotKey | null {
  if (mode === 'transfer') return 'transfer';
  if (mode === 'income') return 'income';
  if (requiresCreditCard(paymentMethod)) return 'expense-credit';
  if (requiresAccount(paymentMethod)) return 'expense-account';
  return null;
}

/** visibility helper for `<AnimatedFormSection visible={…} />` per mode block */
export function isTransactionFormSlotActive(
  slot: TransactionFormSlotKey,
  mode: TransactionSheetMode,
  paymentMethod: PaymentMethod
): boolean {
  return getTransactionFormSlotKey(mode, paymentMethod) === slot;
}
