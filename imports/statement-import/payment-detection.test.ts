import assert from 'node:assert/strict';

import {
  computeImportPreviewInvoiceTotal,
} from '@/imports/statement-import/preview-totals';
import { isStatementPaymentDescription } from '@/imports/statement-import/payment-detection';
import type { ReviewImportItem } from '@/imports/statement-import/types';

function item(
  partial: Partial<ReviewImportItem> & Pick<ReviewImportItem, 'amount' | 'description'>
): ReviewImportItem {
  return {
    id: '1',
    lineNumber: 1,
    purchaseDate: '2026-05-04',
    currentInstallment: 1,
    totalInstallments: 1,
    categoryId: null,
    excluded: false,
    isDuplicate: false,
    ...partial,
  };
}

assert.equal(isStatementPaymentDescription('Pagamento de fatura'), true);
assert.equal(isStatementPaymentDescription('IFOOD'), false);

const total = computeImportPreviewInvoiceTotal([
  item({ description: 'Mercado', amount: 100 }),
  item({
    description: 'Pagamento de fatura',
    amount: -121.58,
    entryKind: 'payment',
  }),
]);
assert.equal(total, 100);

const mislabeled = computeImportPreviewInvoiceTotal([
  item({ description: 'URENTCAR', amount: 9.99, entryKind: 'payment' }),
  item({ description: 'IOF', amount: 1.32, entryKind: 'iof' }),
]);
assert.equal(mislabeled, 11.31);

const afterRemove = computeImportPreviewInvoiceTotal([
  item({ description: 'Mercado', amount: 100 }),
]);
assert.equal(afterRemove, 100);

const withDuplicate = computeImportPreviewInvoiceTotal([
  item({ description: 'URENTCAR', amount: 9.99, isDuplicate: true }),
  item({ description: 'IOF', amount: 1.32, entryKind: 'iof' }),
]);
assert.equal(withDuplicate, 11.31);

console.log('payment-detection.test.ts: ok');
