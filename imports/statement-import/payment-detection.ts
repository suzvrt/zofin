import type {
  ParsedStatementEntry,
  ReviewImportItem,
} from '@/imports/statement-import/types';

/** Pagamento da fatura anterior — não entra no total de compras desta fatura. */
export function isStatementPaymentDescription(description: string): boolean {
  const d = description.trim();
  if (!d) return false;
  if (/^pagamento\b/i.test(d)) return true;
  if (/\bpagamento\b.*\bfatura\b/i.test(d)) return true;
  if (/\bpagamento\s+efetuado\b/i.test(d)) return true;
  return false;
}

export function isStatementPaymentLine(
  item: Pick<ReviewImportItem, 'description' | 'entryKind' | 'amount'>
): boolean {
  if (isStatementPaymentDescription(item.description)) return true;
  // Pagamento de fatura no Itaú vem negativo; compras mal rotuladas no parser ficam positivas.
  if (item.entryKind === 'payment' && item.amount < 0) return true;
  return false;
}

export function inferStatementEntryKind(
  entry: Pick<ParsedStatementEntry, 'description' | 'amount' | 'entryKind'>
): ParsedStatementEntry['entryKind'] {
  if (entry.entryKind) return entry.entryKind;
  if (isStatementPaymentDescription(entry.description)) return 'payment';
  return undefined;
}
