import db from '@/database';
import { Invoice } from '@/types';
import {
  getStatementDueDateForCompetence,
  resolveInvoiceStatus,
} from '@/utils/billing';
import { getCreditCard } from '@/services/creditCards';
import {
  cancelInvoiceDueReminder,
  scheduleInvoiceDueReminder,
} from '@/notification-services/notification-service';

const INVOICE_REMINDER_DAYS = 3;

type InvoiceRow = Invoice;

function enrichInvoice(row: InvoiceRow): Invoice {
  const totalRow = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM credit_transactions WHERE invoiceId = ?`,
    [row.id]
  );
  const displayStatus = resolveInvoiceStatus(row.status, row.dueDate);
  return {
    ...row,
    totalAmount: totalRow?.total ?? 0,
    displayStatus,
  };
}

/**
 * Obtém ou cria fatura de importação por competência explícita.
 * Competência = mês da fatura; vencimento = dia do cartão no mesmo mês/ano.
 */
export function createStatement(
  creditCardId: number,
  competence: string
): Invoice {
  const card = getCreditCard(creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');

  const existing = db.getFirstSync<InvoiceRow>(
    `SELECT * FROM invoices WHERE creditCardId = ? AND competence = ?`,
    [creditCardId, competence]
  );

  if (existing) {
    const expectedDue = getStatementDueDateForCompetence(competence, card.dueDay);
    const txCount = db.getFirstSync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM credit_transactions WHERE invoiceId = ?',
      [existing.id]
    );
    if ((txCount?.n ?? 0) === 0 && existing.dueDate !== expectedDue) {
      db.runSync('UPDATE invoices SET dueDate = ? WHERE id = ?', [
        expectedDue,
        existing.id,
      ]);
      return enrichInvoice({ ...existing, dueDate: expectedDue });
    }
    return enrichInvoice(existing);
  }

  const dueDate = getStatementDueDateForCompetence(competence, card.dueDay);
  const createdAt = new Date().toISOString();

  const result = db.runSync(
    `INSERT INTO invoices (creditCardId, competence, status, dueDate, createdAt, source)
     VALUES (?, ?, 'open', ?, ?, 'statement_import')`,
    [creditCardId, competence, dueDate, createdAt]
  );

  const invoice = enrichInvoice({
    id: result.lastInsertRowId,
    creditCardId,
    competence,
    status: 'open',
    dueDate,
    paidAt: null,
    paymentTransactionId: null,
    createdAt,
  });

  void scheduleInvoiceDueReminder(invoice, card, INVOICE_REMINDER_DAYS);
  return invoice;
}

/** Remove fatura vazia e cancela lembrete. */
export function deleteEmptyStatement(invoiceId: number): void {
  const count = db.getFirstSync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM credit_transactions WHERE invoiceId = ?',
    [invoiceId]
  );
  if ((count?.n ?? 0) > 0) return;

  void cancelInvoiceDueReminder(invoiceId);
  db.runSync('DELETE FROM invoices WHERE id = ?', [invoiceId]);
}
