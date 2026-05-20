import db from '@/database';
import { CreditTransaction } from '@/types';
import { addMonths, splitInstallmentAmounts } from '@/utils/billing';
import { getOrCreateInvoice } from '@/services/invoices';
import { getCreditCard } from '@/services/creditCards';

function newGroupId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getCreditTransactionsByCard(
  creditCardId: number,
  limit = 100
): CreditTransaction[] {
  return db.getAllSync<CreditTransaction>(
    `SELECT ct.*, i.competence
     FROM credit_transactions ct
     JOIN invoices i ON i.id = ct.invoiceId
     WHERE ct.creditCardId = ?
     ORDER BY ct.purchaseDate DESC, ct.installmentNumber DESC
     LIMIT ?`,
    [creditCardId, limit]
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
};

/** New purchase with optional installments — does not touch account balance. */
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
           installmentGroupId, installmentNumber, totalInstallments, notes, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
           installmentGroupId, installmentNumber, totalInstallments, notes, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        ]
      );
    }
  });

  return groupId;
}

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
