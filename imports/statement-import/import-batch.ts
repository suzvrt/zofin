import { createStatementImportPurchase } from '@/services/creditTransactions';
import { createStatementImportPayment } from '@/services/statements/create-statement-import-payment';
import { markInvoicePaidHistorically } from '@/services/invoices';
import { createStatement } from '@/services/statements';
import type {
  ImportBatchResult,
  ReviewImportItem,
  StatementImportOptions,
} from '@/imports/statement-import/types';
import { isDuplicateCreditPurchase } from '@/imports/statement-import/deduplication';
import { totalPurchaseAmount } from '@/imports/statement-import/installment-preview';
import { splitInstallmentAmounts } from '@/utils/billing';

export function importReviewItems(
  creditCardId: number,
  items: ReviewImportItem[],
  options: StatementImportOptions
): ImportBatchResult {
  const result: ImportBatchResult = {
    imported: 0,
    skippedDuplicates: 0,
    skippedExcluded: 0,
    errors: [],
  };

  for (const item of items) {
    if (item.excluded) {
      result.skippedExcluded += 1;
      continue;
    }

    if (item.entryKind === 'payment') {
      if (item.amount >= 0) {
        result.errors.push({
          itemId: item.id,
          message: 'Pagamento deve ter valor negativo.',
        });
        continue;
      }
      try {
        createStatementImportPayment({
          creditCardId,
          paymentDate: item.purchaseDate,
          amount: item.amount,
        });
        result.imported += 1;
      } catch (e) {
        result.errors.push({
          itemId: item.id,
          message: e instanceof Error ? e.message : 'Erro ao registrar pagamento.',
        });
      }
      continue;
    }

    const installmentNumber = Math.min(
      Math.max(1, item.currentInstallment),
      Math.max(1, item.totalInstallments)
    );

    if (
      isDuplicateCreditPurchase({
        creditCardId,
        description: item.description,
        amount: item.amount,
        purchaseDate: item.purchaseDate,
        installmentNumber,
        totalInstallments: Math.max(1, item.totalInstallments),
      })
    ) {
      result.skippedDuplicates += 1;
      continue;
    }

    if (!item.description.trim()) {
      result.errors.push({ itemId: item.id, message: 'Descrição obrigatória.' });
      continue;
    }
    if (item.amount <= 0) {
      result.errors.push({ itemId: item.id, message: 'Valor inválido.' });
      continue;
    }

    try {
      createStatementImportPurchase({
        creditCardId,
        description: item.description,
        installmentAmount: item.amount,
        currentInstallment: item.currentInstallment,
        totalInstallments: item.totalInstallments,
        anchorCompetence: options.invoiceCompetence,
        purchaseDate: item.purchaseDate,
        categoryId: item.categoryId,
      });
      result.imported += 1;
    } catch (e) {
      result.errors.push({
        itemId: item.id,
        message: e instanceof Error ? e.message : 'Erro ao importar.',
      });
    }
  }

  if (options.invoiceAlreadyPaid && result.imported > 0) {
    try {
      const invoice = createStatement(creditCardId, options.invoiceCompetence);
      markInvoicePaidHistorically(invoice.id);
    } catch (e) {
      result.errors.push({
        itemId: '__invoice__',
        message:
          e instanceof Error
            ? e.message
            : 'Compras importadas, mas falha ao marcar fatura como paga.',
      });
    }
  }

  return result;
}

export { totalPurchaseAmount as previewTotalPurchaseAmount };

export function previewInstallmentSplit(
  item: ReviewImportItem
): { amounts: number[]; currentAmount: number } | null {
  if (item.totalInstallments <= 1) return null;
  const total = totalPurchaseAmount(item);
  const amounts = splitInstallmentAmounts(total, item.totalInstallments);
  const idx = Math.min(item.currentInstallment, item.totalInstallments) - 1;
  return { amounts, currentAmount: amounts[idx] ?? item.amount };
}
