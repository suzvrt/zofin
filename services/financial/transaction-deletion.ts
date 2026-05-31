import db from '@/database';
import { TRANSACTION_TYPE_LABELS } from '@/constants/financial-transaction';
import {
  deleteInstallmentGroup,
  getCreditTransaction,
} from '@/services/creditTransactions';
import { reverseInvoicePayment } from '@/services/financial/invoice-payment-reversal';
import { getTransaction } from '@/services/transactions';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';
import { revertRecurringBillPayment } from '@/services/recurring-bill-instances';
import type { EconomicTransaction, Transaction } from '@/types';
import { formatCurrency } from '@/utils/format';

function deleteTransferGroup(transferGroupId: string): void {
  db.runSync('DELETE FROM transactions WHERE transferGroupId = ?', [
    transferGroupId,
  ]);
}

function isLinkedToRecurringBill(transactionId: number): boolean {
  const row = db.getFirstSync<{ id: number }>(
    'SELECT id FROM recurring_bill_instances WHERE transactionId = ?',
    [transactionId]
  );
  return row != null;
}

function isInvoicePayment(transactionId: number): boolean {
  const row = db.getFirstSync<{ id: number }>(
    'SELECT id FROM invoices WHERE paymentTransactionId = ?',
    [transactionId]
  );
  return row != null;
}

/**
 * Remove transação de conta com rollback de obrigações vinculadas.
 * Saldo é recalculado automaticamente (sem coluna de saldo armazenado).
 */
export function deleteAccountTransaction(id: number): void {
  const txn = getTransaction(id);
  if (!txn) throw new Error('Transação não encontrada.');
  const affectedFrom = txn.createdAt;

  if (isLinkedToRecurringBill(id)) {
    revertRecurringBillPayment(id);
    notifyWealthDataChanged(affectedFrom);
    return;
  }

  if (txn.transactionType === 'invoice_payment' || isInvoicePayment(id)) {
    reverseInvoicePayment(id);
    notifyWealthDataChanged(affectedFrom);
    return;
  }

  if (txn.transactionType === 'transfer' && txn.transferGroupId) {
    db.withTransactionSync(() => {
      deleteTransferGroup(txn.transferGroupId!);
    });
    notifyWealthDataChanged(affectedFrom);
    return;
  }

  db.runSync('DELETE FROM transactions WHERE id = ?', [id]);
  notifyWealthDataChanged(affectedFrom);
}

/** Remove compra no cartão e todas as parcelas do mesmo grupo. */
export function deleteCreditPurchase(creditTransactionId: number): void {
  const purchase = getCreditTransaction(creditTransactionId);
  if (!purchase) throw new Error('Compra não encontrada.');
  if (!purchase.installmentGroupId) {
    throw new Error('Compra sem identificador de parcelamento.');
  }
  deleteInstallmentGroup(purchase.installmentGroupId);
}

/** Ledger unificado (`account:` / `credit:`). */
export function deleteEconomicTransaction(economicId: string): void {
  if (economicId.startsWith('account:')) {
    const id = Number(economicId.slice('account:'.length));
    if (!Number.isFinite(id) || id <= 0) {
      throw new Error('Identificador de transação inválido.');
    }
    deleteAccountTransaction(id);
    return;
  }

  if (economicId.startsWith('credit:')) {
    const id = Number(economicId.slice('credit:'.length));
    if (!Number.isFinite(id) || id <= 0) {
      throw new Error('Identificador de compra inválido.');
    }
    deleteCreditPurchase(id);
    return;
  }

  throw new Error('Tipo de movimentação não suportado para exclusão.');
}

export function getAccountTransactionDeleteMessage(txn: Transaction): string {
  const amount = formatCurrency(txn.amount);
  const label = TRANSACTION_TYPE_LABELS[txn.transactionType];

  if (isLinkedToRecurringBill(txn.id)) {
    return `"${txn.description}" (${amount}) será removida e a conta recorrente voltará para pendente. O saldo da conta será restaurado.`;
  }

  switch (txn.transactionType) {
    case 'invoice_payment':
      return `"${txn.description}" (${amount}) será removida. A fatura será reaberta e o saldo da conta de pagamento será restaurado.`;
    case 'transfer':
      return `A transferência "${txn.description}" (${amount}) será removida por completo (entrada e saída).`;
    case 'income':
      return `A receita "${txn.description}" (${amount}) será excluída e o saldo da conta será ajustado.`;
    case 'expense':
      return `A despesa "${txn.description}" (${amount}) será excluída e o saldo da conta será ajustado.`;
    default:
      return `${label}: "${txn.description}" (${amount}) será excluída permanentemente.`;
  }
}

export function getCreditPurchaseDeleteMessage(
  purchase: { description: string; amount: number; totalInstallments: number }
): string {
  const amount = formatCurrency(purchase.amount);
  const parcelHint =
    purchase.totalInstallments > 1
      ? ` Todas as ${purchase.totalInstallments} parcelas desta compra serão removidas.`
      : '';
  return `"${purchase.description}" (${amount}) será excluída.${parcelHint} Os valores das faturas serão recalculados.`;
}

export function getEconomicTransactionDeleteMessage(
  item: EconomicTransaction
): string {
  if (item.source === 'credit_card') {
    const purchase = getCreditTransaction(item.sourceId);
    if (purchase) {
      return getCreditPurchaseDeleteMessage(purchase);
    }
    return `"${item.description}" será excluída e as faturas serão recalculadas.`;
  }

  const txn = getTransaction(item.sourceId);
  if (txn) return getAccountTransactionDeleteMessage(txn);

  return `"${item.description}" será excluída permanentemente.`;
}
