import type {
  ParsedStatementEntry,
  ReviewImportItem,
} from '@/imports/statement-import/types';

function newReviewId(lineNumber: number): string {
  return `line-${lineNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function entriesToReviewItems(
  entries: ParsedStatementEntry[],
  duplicateLineNumbers: Set<number>
): ReviewImportItem[] {
  return entries.map((entry) => ({
    id: newReviewId(entry.lineNumber),
    lineNumber: entry.lineNumber,
    description: entry.description,
    amount: entry.amount,
    purchaseDate: entry.purchaseDate,
    currentInstallment: entry.currentInstallment,
    totalInstallments: entry.totalInstallments,
    categoryId: null,
    excluded: false,
    isDuplicate: duplicateLineNumbers.has(entry.lineNumber),
    entryKind: entry.entryKind,
  }));
}
