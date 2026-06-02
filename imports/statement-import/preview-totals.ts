import { isStatementPaymentLine } from '@/imports/statement-import/payment-detection';
import type { ReviewImportItem } from '@/imports/statement-import/types';

/**
 * Soma dos lançamentos desta fatura (valor da parcela quando parcelado).
 * Inclui duplicatas — reflete o extrato, não só o que será importado de novo.
 * Exclui pagamentos da fatura anterior e itens removidos na revisão.
 */
export function computeImportPreviewInvoiceTotal(
  items: ReviewImportItem[]
): number | null {
  let sum = 0;
  let count = 0;

  for (const item of items) {
    if (item.excluded) continue;
    if (isStatementPaymentLine(item)) continue;
    if (item.amount <= 0) continue;
    sum += item.amount;
    count += 1;
  }

  return count > 0 ? Math.round(sum * 100) / 100 : null;
}
