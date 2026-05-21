import db from '@/database';
import { getCreditCard } from '@/services/creditCards';
import { createStatement } from '@/services/statements/create-statement';
import { generateFutureInstallments } from '@/services/statements/generate-future-installments';

function newGroupId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export type StatementImportPurchaseInput = {
  creditCardId: number;
  description: string;
  /** Valor da parcela (ou total à vista). */
  installmentAmount: number;
  currentInstallment: number;
  totalInstallments: number;
  /** Competência da fatura em que a parcela atual aparece (YYYY-MM). */
  anchorCompetence: string;
  purchaseDate: string;
  categoryId?: number | null;
};

/**
 * Compra importada de fatura CSV — parcelas vinculadas por competência da fatura,
 * não pela data da compra.
 */
export function createStatementImportPurchase(
  input: StatementImportPurchaseInput
): string {
  const card = getCreditCard(input.creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');
  if (!card.active) throw new Error('Cartão inativo.');

  const lines = generateFutureInstallments({
    installmentAmount: input.installmentAmount,
    currentInstallment: input.currentInstallment,
    totalInstallments: input.totalInstallments,
    anchorCompetence: input.anchorCompetence,
    purchaseDate: input.purchaseDate,
  });

  const groupId = newGroupId();
  const createdAt = new Date().toISOString();
  const totalInstallments = Math.max(1, Math.floor(input.totalInstallments));

  db.withTransactionSync(() => {
    for (const line of lines) {
      const invoice = createStatement(input.creditCardId, line.competence);

      db.runSync(
        `INSERT INTO credit_transactions
          (creditCardId, invoiceId, description, amount, purchaseDate,
           installmentGroupId, installmentNumber, totalInstallments, notes, createdAt,
           categoryId, createdByStatementImport)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          input.creditCardId,
          invoice.id,
          input.description.trim(),
          line.amount,
          line.purchaseDate,
          groupId,
          line.installmentNumber,
          totalInstallments,
          null,
          createdAt,
          input.categoryId ?? null,
        ]
      );
    }
  });

  return groupId;
}
