import db from '@/database';
import {
  cancelInvoiceDueReminder,
  scheduleInvoiceDueReminder,
} from '@/notification-services/notification-service';
import { getCreditCard } from '@/services/creditCards';
import { getInvoice } from '@/services/invoices';
import { roundMoney } from '@/services/financial/invoice-balance';
import type { InvoiceStatus } from '@/types';
import { resolveInvoiceStatus } from '@/utils/billing';

const INVOICE_REMINDER_DAYS = 3;

/** Status armazenado após desfazer pagamento (open → closed se vencida). */
function statusAfterReopen(dueDate: string): InvoiceStatus {
  const display = resolveInvoiceStatus('open', dueDate);
  return display === 'closed' ? 'closed' : 'open';
}

/**
 * Desfaz liquidação de fatura: reabre obrigação e remove débito no extrato.
 * O saldo da conta é restaurado ao excluir a transação de pagamento.
 */
export function reverseInvoicePayment(transactionId: number): void {
  const invoice = db.getFirstSync<{
    id: number;
    creditCardId: number;
    dueDate: string;
    amountPaid: number;
  }>(
    `SELECT id, creditCardId, dueDate, amountPaid FROM invoices WHERE paymentTransactionId = ?`,
    [transactionId]
  );
  if (!invoice) {
    throw new Error('Fatura vinculada a este pagamento não foi encontrada.');
  }

  const txn = db.getFirstSync<{ amount: number }>(
    'SELECT amount FROM transactions WHERE id = ?',
    [transactionId]
  );
  if (!txn) {
    throw new Error('Transação de pagamento não encontrada.');
  }

  const newAmountPaid = roundMoney(
    Math.max(0, (invoice.amountPaid ?? 0) - txn.amount)
  );
  const newStatus = statusAfterReopen(invoice.dueDate);

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE invoices
       SET status = ?,
           paidAt = NULL,
           paymentTransactionId = NULL,
           amountPaid = ?
       WHERE id = ?`,
      [newStatus, newAmountPaid, invoice.id]
    );
    db.runSync('DELETE FROM transactions WHERE id = ?', [transactionId]);
  });

  void cancelInvoiceDueReminder(invoice.id);

  const card = getCreditCard(invoice.creditCardId);
  const updated = getInvoice(invoice.id);
  if (card && updated && updated.status !== 'paid') {
    void scheduleInvoiceDueReminder(updated, card, INVOICE_REMINDER_DAYS);
  }
}

/** Desfaz pagamento de uma fatura — não remove compras nem altera o cartão. */
export function revertInvoicePaymentByInvoiceId(invoiceId: number): void {
  const invoice = getInvoice(invoiceId);
  if (!invoice) throw new Error('Fatura não encontrada.');
  if (invoice.paymentTransactionId == null) {
    throw new Error('Não há pagamento recente para desfazer nesta fatura.');
  }
  reverseInvoicePayment(invoice.paymentTransactionId);
}
