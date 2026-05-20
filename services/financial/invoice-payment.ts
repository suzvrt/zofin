import db from '@/database';
import type { Invoice } from '@/types';
import { createAccountTransaction } from '@/services/transactions';
import { cancelInvoiceDueReminder } from '@/notification-services/notification-service';

/**
 * Liquida obrigação da fatura: reduz saldo da conta, sem impacto analítico.
 */
export function settleInvoicePayment(
  invoice: Invoice,
  accountId: number,
  cardName: string
): number {
  if (invoice.status === 'paid') throw new Error('Fatura já está paga.');
  const total = invoice.totalAmount ?? 0;
  if (total <= 0) throw new Error('Fatura sem valor para pagar.');

  const description = `Fatura ${cardName} · ${invoice.competence}`;
  const paidAt = new Date().toISOString();
  let txnId = 0;

  db.withTransactionSync(() => {
    txnId = createAccountTransaction({
      accountId,
      transactionType: 'invoice_payment',
      amount: total,
      description,
    });
    db.runSync(
      `UPDATE invoices SET status = 'paid', paidAt = ?, paymentTransactionId = ?
       WHERE id = ?`,
      [paidAt, txnId, invoice.id]
    );
  });

  void cancelInvoiceDueReminder(invoice.id);
  return txnId;
}
