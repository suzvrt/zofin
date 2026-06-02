import db from '@/database';
import { formatBillPaymentLabel } from '@/constants/payment-settlement';
import { payInvoice } from '@/services/invoices';
import { getCreditCard } from '@/services/creditCards';
import { revertInvoicePaymentByInvoiceId } from '@/services/financial/invoice-payment-reversal';
import {
  deleteRecurringBillInstance,
  getRecurringBillInstance,
  getRecurringBillsDashboard,
  payRecurringBillInstance,
  revertRecurringBillInstancePayment,
  syncOverdueInstances,
} from '@/services/recurring-bill-instances';
import { syncClosedInvoices } from '@/services/invoices';
import { getRecurringBillTemplate } from '@/services/recurring-bill-templates';
import { invalidateAfterTransactionWrite } from '@/services/transaction-cache-invalidation';
import {
  getInvoiceAmountPaid,
  getInvoiceBalanceDue,
  isInvoiceFullyPaid,
} from '@/services/financial/invoice-balance';
import { getInvoice } from '@/services/invoices';
import { formatCurrency } from '@/utils/format';
import { formatBillCompetenceLabel } from '@/utils/recurrence-helpers';
import type { Invoice } from '@/types';
import type { PayableItem, PayablesDashboard, PayableSourceType } from '@/types/payables';
import type {
  PayRecurringBillOptions,
  RecurringBillInstance,
} from '@/types/recurring-bills';
import { formatCompetenceLabel } from '@/utils/billing';
import {
  billInstanceToPayableStatus,
  compareDueDates,
  invoiceToPayableStatus,
  isPastDue,
  parsePayableItemId,
  payableItemId,
} from '@/utils/payable-status';
import { resolveInvoiceStatus } from '@/utils/billing';

function billToPayableItem(bill: RecurringBillInstance): PayableItem {
  const status = billInstanceToPayableStatus(
    bill.displayStatus ?? bill.status,
    bill.dueDate
  );
  const paymentDetail =
    bill.status === 'paid'
      ? formatBillPaymentLabel(bill.paymentSettlementType, bill.creditCardName)
      : null;

  return {
    id: payableItemId('recurring_bill', bill.id),
    sourceId: bill.id,
    sourceType: 'recurring_bill',
    title: bill.templateName ?? 'Conta',
    amount: bill.amount,
    dueDate: bill.dueDate,
    status,
    accountId: bill.accountId,
    paymentDetail,
  };
}

function invoiceToPayableItem(
  invoice: Invoice,
  cardName: string,
  accountId: number
): PayableItem {
  const displayStatus = resolveInvoiceStatus(invoice.status, invoice.dueDate);
  const status = invoiceToPayableStatus(displayStatus, invoice.dueDate);
  const competenceLabel = formatCompetenceLabel(invoice.competence);
  const total = invoice.totalAmount ?? 0;
  const paid = getInvoiceAmountPaid(invoice);
  const balance = getInvoiceBalanceDue(invoice);
  const paymentDetail =
    paid > 0 && balance > 0
      ? `Pago ${formatCurrency(paid)} de ${formatCurrency(total)}`
      : null;

  return {
    id: payableItemId('credit_card_invoice', invoice.id),
    sourceId: invoice.id,
    sourceType: 'credit_card_invoice',
    title: `Fatura ${cardName}`,
    subtitle: competenceLabel,
    amount: status === 'paid' ? total : balance,
    dueDate: invoice.dueDate,
    status,
    accountId,
    paymentDetail,
  };
}

function enrichInvoiceRow(row: Invoice): Invoice {
  const totalRow = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM credit_transactions WHERE invoiceId = ?`,
    [row.id]
  );
  return {
    ...row,
    totalAmount: totalRow?.total ?? 0,
    displayStatus: resolveInvoiceStatus(row.status, row.dueDate),
  };
}

/** Sync domain state needed before listing payables. */
export function syncPayableSources(): void {
  syncOverdueInstances();
  const cards = db.getAllSync<{ id: number }>(
    `SELECT id FROM credit_cards WHERE active = 1`
  );
  for (const card of cards) {
    syncClosedInvoices(card.id);
  }
}

export function listPendingInvoicesAsPayables(): PayableItem[] {
  const rows = db.getAllSync<Invoice & { cardName: string; accountId: number }>(
    `SELECT i.*, c.name AS cardName, c.accountId
     FROM invoices i
     JOIN credit_cards c ON i.creditCardId = c.id
     WHERE c.active = 1 AND i.status IN ('open', 'closed')
     ORDER BY i.dueDate ASC`
  );

  return rows
    .map((row) => {
      const invoice = enrichInvoiceRow(row);
      return invoiceToPayableItem(invoice, row.cardName, row.accountId);
    })
    .filter((p) => p.status !== 'paid' && p.amount > 0);
}

export function listAllPayables(): PayableItem[] {
  syncPayableSources();
  const billsDash = getRecurringBillsDashboard();
  const bills = [...billsDash.overdue, ...billsDash.upcoming].map(billToPayableItem);
  const invoices = listPendingInvoicesAsPayables();
  return [...bills, ...invoices].sort((a, b) => compareDueDates(a.dueDate, b.dueDate));
}

export function getPayablesDashboard(): PayablesDashboard {
  syncPayableSources();

  const billsDash = getRecurringBillsDashboard();
  const billUpcoming = billsDash.upcoming.map(billToPayableItem);
  const billOverdue = billsDash.overdue.map(billToPayableItem);

  const invoiceRows = db.getAllSync<Invoice & { cardName: string; accountId: number }>(
    `SELECT i.*, c.name AS cardName, c.accountId
     FROM invoices i
     JOIN credit_cards c ON i.creditCardId = c.id
     WHERE c.active = 1
     ORDER BY i.dueDate ASC`
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const invoiceUpcoming: PayableItem[] = [];
  const invoiceOverdue: PayableItem[] = [];
  const invoiceRecentlyPaid: PayableItem[] = [];

  for (const row of invoiceRows) {
    const invoice = enrichInvoiceRow(row);
    const payable = invoiceToPayableItem(invoice, row.cardName, row.accountId);

    if (payable.status === 'paid') {
      if (invoice.paidAt && new Date(invoice.paidAt) >= thirtyDaysAgo) {
        invoiceRecentlyPaid.push(payable);
      }
      continue;
    }

    if (payable.amount <= 0) continue;

    if (payable.status === 'overdue') {
      invoiceOverdue.push(payable);
    } else {
      invoiceUpcoming.push(payable);
    }
  }

  const upcoming = [...billUpcoming, ...invoiceUpcoming].sort((a, b) =>
    compareDueDates(a.dueDate, b.dueDate)
  );
  const overdue = [...billOverdue, ...invoiceOverdue].sort((a, b) =>
    compareDueDates(a.dueDate, b.dueDate)
  );

  const recentlyPaid = [
    ...billsDash.recentlyPaid.map(billToPayableItem),
    ...invoiceRecentlyPaid.sort(
      (a, b) => compareDueDates(b.dueDate, a.dueDate)
    ),
  ].slice(0, 10);

  return {
    upcoming,
    overdue,
    recentlyPaid,
    pendingCount: upcoming.length + overdue.length,
  };
}

export function getPayableItem(
  sourceType: PayableSourceType,
  sourceId: number
): PayableItem | null {
  if (sourceType === 'recurring_bill') {
    const bill = getRecurringBillInstance(sourceId);
    return bill ? billToPayableItem(bill) : null;
  }

  const row = db.getFirstSync<Invoice & { cardName: string; accountId: number }>(
    `SELECT i.*, c.name AS cardName, c.accountId
     FROM invoices i
     JOIN credit_cards c ON i.creditCardId = c.id
     WHERE i.id = ?`,
    [sourceId]
  );
  if (!row) return null;
  return invoiceToPayableItem(enrichInvoiceRow(row), row.cardName, row.accountId);
}

export function getPayableItemById(id: string): PayableItem | null {
  const { sourceType, sourceId } = parsePayableItemId(id);
  return getPayableItem(sourceType, sourceId);
}

export type PayPayableOptions = PayRecurringBillOptions & {
  accountId?: number;
  /** Valor desta liquidação (faturas parciais ou ajuste pontual). */
  paymentAmount?: number;
};

export function payPayableItem(
  sourceType: PayableSourceType,
  sourceId: number,
  options?: PayPayableOptions | number
): void {
  const opts: PayPayableOptions =
    typeof options === 'number' ? { accountId: options } : (options ?? {});

  if (sourceType === 'recurring_bill') {
    payRecurringBillInstance(sourceId, opts);
    invalidateAfterTransactionWrite();
    return;
  }
  payInvoice(sourceId, opts.accountId, opts.paymentAmount);
  invalidateAfterTransactionWrite();
}

export function payPayableItemById(id: string, options?: PayPayableOptions | number): void {
  const { sourceType, sourceId } = parsePayableItemId(id);
  payPayableItem(sourceType, sourceId, options);
}

/**
 * Desfaz um pagamento registrado (conta recorrente ou fatura).
 * Afeta apenas a instância/fatura selecionada — templates e outros pagamentos intactos.
 */
export function undoPayablePayment(
  sourceType: PayableSourceType,
  sourceId: number
): void {
  if (sourceType === 'recurring_bill') {
    revertRecurringBillInstancePayment(sourceId);
    invalidateAfterTransactionWrite();
    return;
  }
  revertInvoicePaymentByInvoiceId(sourceId);
  invalidateAfterTransactionWrite();
}

export function undoPayablePaymentById(id: string): void {
  const { sourceType, sourceId } = parsePayableItemId(id);
  undoPayablePayment(sourceType, sourceId);
}

/** Exclui competência não paga de conta recorrente (não afeta template nem outras competências). */
export function deletePayableInstance(
  sourceType: PayableSourceType,
  sourceId: number
): void {
  if (sourceType !== 'recurring_bill') {
    throw new Error('Apenas competências de contas recorrentes podem ser excluídas.');
  }
  deleteRecurringBillInstance(sourceId);
}

export function getPayableDeleteInstanceMessage(payable: PayableItem): string {
  if (payable.sourceType !== 'recurring_bill') {
    throw new Error('Tipo de pagamento não suportado para exclusão.');
  }

  const bill = getRecurringBillInstance(payable.sourceId);
  const competenceLabel = bill
    ? formatBillCompetenceLabel(
        bill.competence,
        getRecurringBillTemplate(bill.templateId)?.recurrence ?? 'monthly'
      )
    : null;
  const title = competenceLabel
    ? `${payable.title} · ${competenceLabel}`
    : payable.title;
  const statusHint =
    payable.status === 'overdue' ? 'vencida' : 'pendente';

  return (
    `Excluir "${title}" (${formatCurrency(payable.amount)})?\n\n` +
    `Esta competência ${statusHint} será removida. O template e as demais competências do mesmo template não serão alterados.`
  );
}

export function getPayableUndoPaymentMessage(payable: PayableItem): string {
  const amount = formatCurrency(payable.amount);

  if (payable.sourceType === 'recurring_bill') {
    const bill = getRecurringBillInstance(payable.sourceId);
    const competenceLabel = bill
      ? formatBillCompetenceLabel(
          bill.competence,
          getRecurringBillTemplate(bill.templateId)?.recurrence ?? 'monthly'
        )
      : null;
    const title = competenceLabel
      ? `${payable.title} · ${competenceLabel}`
      : payable.title;
    const billInstance = getRecurringBillInstance(payable.sourceId);
    const viaCard = billInstance?.paymentSettlementType === 'credit_card';

    return (
      `Desfazer o pagamento de "${title}" (${amount})?\n\n` +
      'Apenas esta competência voltará para pendente. O template e os demais pagamentos do mesmo template não serão alterados.' +
      (viaCard
        ? ' A compra será removida da fatura do cartão (o saldo bancário não foi alterado no pagamento).'
        : ' O saldo da conta será restaurado.')
    );
  }

  const invoice = getInvoice(payable.sourceId);
  const partialHint =
    invoice &&
    getInvoiceAmountPaid(invoice) > 0 &&
    !isInvoiceFullyPaid(invoice)
      ? '\n\nSerá desfeito apenas o último pagamento registrado.'
      : '';

  return (
    `Desfazer o pagamento de "${payable.title}" · ${amount}?\n\n` +
    'A fatura voltará a exibir saldo em aberto (se ainda houver). As compras no cartão e o cadastro do cartão não serão alterados. O saldo da conta será restaurado.' +
    partialHint
  );
}

/** Next unpaid item by due date (bills + invoices). */
export function getNextPayable(): PayableItem | null {
  const all = listAllPayables().filter((p) => p.status !== 'paid');
  return all[0] ?? null;
}

export { isPastDue };
