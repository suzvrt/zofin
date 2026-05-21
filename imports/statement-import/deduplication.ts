import db from '@/database';
import type { ReviewImportItem } from '@/imports/statement-import/types';

export type DuplicateCheckInput = {
  creditCardId: number;
  description: string;
  amount: number;
  purchaseDate: string;
  installmentNumber: number;
  totalInstallments: number;
};

/** Verifica se já existe compra equivalente no cartão. */
export function isDuplicateCreditPurchase(input: DuplicateCheckInput): boolean {
  const desc = input.description.trim().toLowerCase();
  const day = input.purchaseDate.slice(0, 10);

  const row = db.getFirstSync<{ id: number }>(
    `SELECT ct.id
     FROM credit_transactions ct
     WHERE ct.creditCardId = ?
       AND LOWER(TRIM(ct.description)) = ?
       AND ABS(ct.amount - ?) < 0.01
       AND date(ct.purchaseDate) = date(?)
       AND ct.installmentNumber = ?
       AND ct.totalInstallments = ?
     LIMIT 1`,
    [
      input.creditCardId,
      desc,
      input.amount,
      day,
      input.installmentNumber,
      input.totalInstallments,
    ]
  );

  return row != null;
}

export function findDuplicateLineNumbers(
  creditCardId: number,
  entries: {
    lineNumber: number;
    description: string;
    amount: number;
    purchaseDate: string;
    currentInstallment: number;
    totalInstallments: number;
  }[]
): Set<number> {
  const dupes = new Set<number>();
  for (const entry of entries) {
    if (
      isDuplicateCreditPurchase({
        creditCardId,
        description: entry.description,
        amount: entry.amount,
        purchaseDate: entry.purchaseDate,
        installmentNumber: entry.currentInstallment,
        totalInstallments: entry.totalInstallments,
      })
    ) {
      dupes.add(entry.lineNumber);
    }
  }
  return dupes;
}

/** Reavalia duplicatas após edição na revisão. */
export function refreshDuplicateFlags(
  creditCardId: number,
  items: ReviewImportItem[]
): void {
  for (const item of items) {
    if (item.excluded) {
      item.isDuplicate = false;
      continue;
    }
    item.isDuplicate = isDuplicateCreditPurchase({
      creditCardId,
      description: item.description,
      amount: item.amount,
      purchaseDate: item.purchaseDate,
      installmentNumber: item.currentInstallment,
      totalInstallments: item.totalInstallments,
    });
  }
}
