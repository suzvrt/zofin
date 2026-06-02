import db from '@/database';
import { Invoice, InvoiceStatus } from '@/types';
import {
  getCompetenceForPurchase,
  getStatementDueDateForCompetence,
  resolveInvoiceStatus,
} from '@/utils/billing';
import {
  cancelInvoiceDueReminder,
  scheduleInvoiceDueReminder,
} from '@/notification-services/notification-service';
import { getCreditCard } from '@/services/creditCards';
import { settleInvoicePayment } from '@/services/financial/invoice-payment';
import {
  getInvoiceAmountPaid,
  getInvoiceBalanceDue,
  isInvoiceFullyPaid,
} from '@/services/financial/invoice-balance';
import { createStatement } from '@/services/statements/create-statement';

const INVOICE_REMINDER_DAYS = 3;

type InvoiceRow = Invoice;

function enrichInvoice(row: InvoiceRow): Invoice {
  const totalRow = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM credit_transactions WHERE invoiceId = ?`,
    [row.id]
  );
  const totalAmount = totalRow?.total ?? 0;
  const amountPaid = getInvoiceAmountPaid(row);
  const enriched: Invoice = {
    ...row,
    amountPaid,
    totalAmount,
    balanceDue: getInvoiceBalanceDue({ totalAmount, amountPaid }),
  };
  const displayStatus = resolveInvoiceStatus(row.status, row.dueDate);
  return {
    ...enriched,
    displayStatus: isInvoiceFullyPaid(enriched) ? 'paid' : displayStatus,
  };
}

export function getInvoice(id: number): Invoice | null {
  const row = db.getFirstSync<InvoiceRow>(
    'SELECT * FROM invoices WHERE id = ?',
    [id]
  );
  return row ? enrichInvoice(row) : null;
}

export function getInvoicesByCard(creditCardId: number): Invoice[] {
  const rows = db.getAllSync<InvoiceRow>(
    `SELECT * FROM invoices WHERE creditCardId = ?
     ORDER BY competence DESC`,
    [creditCardId]
  );
  return rows.map(enrichInvoice);
}

/** @deprecated Prefer `createStatement` — mantido para compatibilidade interna. */
export function getOrCreateInvoiceByCompetence(
  creditCardId: number,
  competence: string
): Invoice {
  return createStatement(creditCardId, competence);
}

/**
 * Marca fatura como paga sem movimentar conta (histórico importado).
 * Não cria invoice_payment nem pendência em contas a pagar.
 */
export function markInvoicePaidHistorically(invoiceId: number): void {
  const invoice = getInvoice(invoiceId);
  if (!invoice) throw new Error('Fatura não encontrada.');
  if (invoice.status === 'paid') return;

  const paidAt = new Date().toISOString();
  const total = invoice.totalAmount ?? 0;
  db.runSync(
    `UPDATE invoices SET status = 'paid', paidAt = ?, paymentTransactionId = NULL, amountPaid = ?
     WHERE id = ?`,
    [paidAt, total, invoiceId]
  );
  void cancelInvoiceDueReminder(invoiceId);
}

export function getOrCreateInvoice(
  creditCardId: number,
  purchaseDate: string
): Invoice {
  const card = getCreditCard(creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');

  const competence = getCompetenceForPurchase(
    new Date(purchaseDate),
    card.closingDay
  );

  const existing = db.getFirstSync<InvoiceRow>(
    `SELECT * FROM invoices WHERE creditCardId = ? AND competence = ?`,
    [creditCardId, competence]
  );

  if (existing) {
    if (existing.status === 'paid') {
      throw new Error('Fatura deste período já foi paga. Ajuste a data da compra.');
    }
    return enrichInvoice(existing);
  }

  // Vencimento no mesmo mês/ano da competência, no dia configurado do cartão.
  // Mantém consistência com `createStatement()` (importação CSV).
  const dueDate = getStatementDueDateForCompetence(competence, card.dueDay);
  const createdAt = new Date().toISOString();

  const result = db.runSync(
    `INSERT INTO invoices (creditCardId, competence, status, dueDate, createdAt)
     VALUES (?, ?, 'open', ?, ?)`,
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

export function payInvoice(
  invoiceId: number,
  accountId?: number,
  paymentAmount?: number
): void {
  const invoice = getInvoice(invoiceId);
  if (!invoice) throw new Error('Fatura não encontrada.');
  if (invoice.status === 'paid' && isInvoiceFullyPaid(invoice)) {
    throw new Error('Fatura já está paga.');
  }
  if ((invoice.totalAmount ?? 0) <= 0) {
    throw new Error('Fatura sem valor para pagar.');
  }

  const card = getCreditCard(invoice.creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');

  const payAccountId = accountId ?? card.accountId;
  if (!payAccountId) {
    throw new Error('Selecione uma conta para o pagamento.');
  }

  settleInvoicePayment(invoice, payAccountId, card.name, paymentAmount);
}

export function syncClosedInvoices(creditCardId: number): void {
  const invoices = db.getAllSync<InvoiceRow>(
    `SELECT * FROM invoices WHERE creditCardId = ? AND status = 'open'`,
    [creditCardId]
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const inv of invoices) {
    const due = new Date(inv.dueDate);
    due.setHours(0, 0, 0, 0);
    if (due < today) {
      db.runSync(`UPDATE invoices SET status = 'closed' WHERE id = ?`, [inv.id]);
    }
  }
}

export function getInvoiceStatusLabel(status: InvoiceStatus): string {
  const labels: Record<InvoiceStatus, string> = {
    open: 'Aberta',
    closed: 'Fechada',
    paid: 'Paga',
  };
  return labels[status];
}
