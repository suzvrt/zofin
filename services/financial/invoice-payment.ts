import db from '@/database';
import type { Invoice } from '@/types';
import { createAccountTransaction } from '@/services/transactions';
import { cancelInvoiceDueReminder } from '@/notification-services/notification-service';
import {
  getInvoiceAmountPaid,
  isInvoiceFullyPaid,
  roundMoney,
  validateInvoicePaymentAmount,
} from '@/services/financial/invoice-balance';
import { resolveInvoiceStatus } from '@/utils/billing';

/**
 * Liquida obrigação da fatura (total ou parcial): reduz saldo da conta, sem impacto analítico.
 */
export function settleInvoicePayment(
  invoice: Invoice,
  accountId: number,
  cardName: string,
  paymentAmount?: number
): number {
  if (invoice.status === 'paid' && isInvoiceFullyPaid(invoice)) {
    throw new Error('Fatura já está paga.');
  }
  const total = invoice.totalAmount ?? 0;
  if (total <= 0) throw new Error('Fatura sem valor para pagar.');

  const amount =
    paymentAmount != null
      ? roundMoney(paymentAmount)
      : roundMoney(invoice.balanceDue ?? total - getInvoiceAmountPaid(invoice));

  validateInvoicePaymentAmount(amount, invoice);

  const description = `Fatura ${cardName} · ${invoice.competence}`;
  const paidAt = new Date().toISOString();
  const newAmountPaid = roundMoney(getInvoiceAmountPaid(invoice) + amount);
  const fullyPaid = isInvoiceFullyPaid({
    totalAmount: total,
    amountPaid: newAmountPaid,
  });
  let txnId = 0;

  db.withTransactionSync(() => {
    txnId = createAccountTransaction({
      accountId,
      transactionType: 'invoice_payment',
      amount,
      description,
      createdAt: paidAt,
    });

    if (fullyPaid) {
      db.runSync(
        `UPDATE invoices
         SET status = 'paid',
             paidAt = ?,
             paymentTransactionId = ?,
             amountPaid = ?
         WHERE id = ?`,
        [paidAt, txnId, newAmountPaid, invoice.id]
      );
    } else {
      const nextStatus =
        invoice.status === 'closed'
          ? 'closed'
          : resolveInvoiceStatus('open', invoice.dueDate);
      db.runSync(
        `UPDATE invoices
         SET paymentTransactionId = ?,
             amountPaid = ?,
             paidAt = NULL,
             status = ?
         WHERE id = ?`,
        [txnId, newAmountPaid, nextStatus, invoice.id]
      );
    }
  });

  if (fullyPaid) {
    void cancelInvoiceDueReminder(invoice.id);
  }
  return txnId;
}
