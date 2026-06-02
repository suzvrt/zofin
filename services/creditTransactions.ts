import db from '@/database';
import { CreditTransaction } from '@/types';
import { addMonths, splitInstallmentAmounts } from '@/utils/billing';
import { getOrCreateInvoice } from '@/services/invoices';
import { createStatementImportPurchase } from '@/services/statements/create-statement-import-purchase';
import { getCreditCard } from '@/services/creditCards';
import type { AnalyticsPeriod } from '@/services/financial/analytics';
import { inclusivePeriodDateBounds } from '@/services/financial/period-bounds';

function newGroupId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export type CreditTransactionsQuery = {
  limit?: number;
  period?: AnalyticsPeriod;
};

function creditPeriodClause(period?: AnalyticsPeriod): {
  sql: string;
  params: (string | number)[];
} {
  if (!period) return { sql: '', params: [] };

  const [start, end] = inclusivePeriodDateBounds(period);

  return {
    sql: ' AND date(ct.purchaseDate) >= date(?) AND date(ct.purchaseDate) <= date(?)',
    params: [start, end],
  };
}

export function getCreditTransactionCountByCard(
  creditCardId: number,
  query: CreditTransactionsQuery = {}
): number {
  const period = creditPeriodClause(query.period);
  const row = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM credit_transactions ct
     WHERE ct.creditCardId = ?${period.sql}`,
    [creditCardId, ...period.params]
  );
  return row?.count ?? 0;
}

export function getCreditTransactionsByCard(
  creditCardId: number,
  query: CreditTransactionsQuery = {}
): CreditTransaction[] {
  const limit = query.limit;
  const period = creditPeriodClause(query.period);
  const baseSql = `SELECT ct.*, i.competence, c.name AS categoryName
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     LEFT JOIN categories c ON c.id = ct.categoryId
     WHERE ct.creditCardId = ?${period.sql}
     ORDER BY ct.purchaseDate DESC, ct.installmentNumber DESC`;

  if (limit != null && limit > 0) {
    return db.getAllSync<CreditTransaction>(`${baseSql} LIMIT ?`, [
      creditCardId,
      ...period.params,
      limit,
    ]);
  }

  return db.getAllSync<CreditTransaction>(baseSql, [creditCardId, ...period.params]);
}

export function getCreditTransactionCountByInvoice(invoiceId: number): number {
  const row = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM credit_transactions WHERE invoiceId = ?`,
    [invoiceId]
  );
  return row?.count ?? 0;
}

export function getCreditTransactionsByInvoice(
  invoiceId: number,
  limit?: number
): CreditTransaction[] {
  const baseSql = `SELECT ct.*, i.competence, c.name AS categoryName
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     LEFT JOIN categories c ON c.id = ct.categoryId
     WHERE ct.invoiceId = ?
     ORDER BY ct.purchaseDate DESC, ct.installmentNumber DESC`;

  if (limit != null && limit > 0) {
    return db.getAllSync<CreditTransaction>(`${baseSql} LIMIT ?`, [invoiceId, limit]);
  }

  return db.getAllSync<CreditTransaction>(baseSql, [invoiceId]);
}

export function getCreditTransaction(id: number): CreditTransaction | null {
  const row = db.getFirstSync<CreditTransaction>(
    `SELECT ct.*, i.competence, c.name AS categoryName
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     LEFT JOIN categories c ON c.id = ct.categoryId
     WHERE ct.id = ?`,
    [id]
  );
  return row ?? null;
}

/** Atualiza categoria de todas as parcelas do mesmo grupo. */
export function updateInstallmentGroupCategory(
  installmentGroupId: string,
  categoryId: number | null
): void {
  const group = getInstallmentGroup(installmentGroupId);
  if (group.length === 0) throw new Error('Compra não encontrada.');

  if (categoryId != null) {
    const cat = db.getFirstSync<{ id: number }>(
      'SELECT id FROM categories WHERE id = ? AND active = 1',
      [categoryId]
    );
    if (!cat) throw new Error('Categoria inválida.');
  }

  db.runSync(
    'UPDATE credit_transactions SET categoryId = ? WHERE installmentGroupId = ?',
    [categoryId, installmentGroupId]
  );
}

export function getInstallmentGroup(
  installmentGroupId: string
): CreditTransaction[] {
  return db.getAllSync<CreditTransaction>(
    `SELECT ct.*, i.competence
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     WHERE ct.installmentGroupId = ?
     ORDER BY ct.installmentNumber ASC`,
    [installmentGroupId]
  );
}

export type CreatePurchaseInput = {
  creditCardId: number;
  description: string;
  totalAmount: number;
  purchaseDate: string;
  installments: number;
  notes?: string | null;
  categoryId?: number | null;
};

/**
 * Compra no cartão — gasto econômico imediato (analytics via credit_transactions).
 * Não movimenta saldo da conta até a fatura ser paga (invoice_payment).
 */
export function createCreditPurchase(input: CreatePurchaseInput): string {
  const card = getCreditCard(input.creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');
  if (!card.active) throw new Error('Cartão inativo.');

  const count = Math.max(1, Math.floor(input.installments));
  const amounts = splitInstallmentAmounts(input.totalAmount, count);
  const groupId = newGroupId();
  const baseDate = new Date(input.purchaseDate);
  const createdAt = new Date().toISOString();

  db.withTransactionSync(() => {
    for (let i = 0; i < count; i++) {
      const purchaseDate = addMonths(baseDate, i).toISOString();
      const invoice = getOrCreateInvoice(input.creditCardId, purchaseDate);

      db.runSync(
        `INSERT INTO credit_transactions
          (creditCardId, invoiceId, description, amount, purchaseDate,
           installmentGroupId, installmentNumber, totalInstallments, notes, createdAt, categoryId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.creditCardId,
          invoice.id,
          input.description.trim(),
          amounts[i],
          purchaseDate,
          groupId,
          i + 1,
          count,
          input.notes?.trim() || null,
          createdAt,
          input.categoryId ?? null,
        ]
      );
    }
  });

  return groupId;
}

export type CreateExistingInstallmentInput = {
  creditCardId: number;
  description: string;
  totalAmount: number;
  totalInstallments: number;
  remainingInstallments: number;
  approximatePurchaseDate: string;
  notes?: string | null;
  categoryId?: number | null;
};

/** Parcelamento já em andamento — gera só parcelas futuras. */
export function createExistingInstallmentPlan(
  input: CreateExistingInstallmentInput
): string {
  const total = Math.floor(input.totalInstallments);
  const remaining = Math.floor(input.remainingInstallments);
  if (remaining < 1 || remaining > total) {
    throw new Error('Parcelas restantes inválidas.');
  }

  const paidCount = total - remaining;
  const amounts = splitInstallmentAmounts(input.totalAmount, total);
  const groupId = newGroupId();
  const baseDate = new Date(input.approximatePurchaseDate);
  const createdAt = new Date().toISOString();

  db.withTransactionSync(() => {
    for (let i = paidCount; i < total; i++) {
      const installmentNumber = i + 1;
      const purchaseDate = addMonths(baseDate, i).toISOString();
      const invoice = getOrCreateInvoice(input.creditCardId, purchaseDate);

      db.runSync(
        `INSERT INTO credit_transactions
          (creditCardId, invoiceId, description, amount, purchaseDate,
           installmentGroupId, installmentNumber, totalInstallments, notes, createdAt, categoryId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.creditCardId,
          invoice.id,
          input.description.trim(),
          amounts[i],
          purchaseDate,
          groupId,
          installmentNumber,
          total,
          input.notes?.trim() || null,
          createdAt,
          input.categoryId ?? null,
        ]
      );
    }
  });

  return groupId;
}

export type { StatementImportPurchaseInput } from '@/services/statements/create-statement-import-purchase';
export { createStatementImportPurchase };

export function deleteInstallmentGroup(installmentGroupId: string): void {
  const rows = getInstallmentGroup(installmentGroupId);
  if (rows.length === 0) return;

  const paidInvoice = db.getFirstSync<{ id: number }>(
    `SELECT i.id FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     WHERE ct.installmentGroupId = ? AND i.status = 'paid' LIMIT 1`,
    [installmentGroupId]
  );
  if (paidInvoice) {
    throw new Error('Não é possível excluir: há parcelas em faturas já pagas.');
  }

  db.withTransactionSync(() => {
    db.runSync(
      'DELETE FROM credit_transactions WHERE installmentGroupId = ?',
      [installmentGroupId]
    );
  });
}
