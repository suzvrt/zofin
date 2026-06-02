/**
 * Executar: npx tsx services/financial/invoice-balance.test.ts
 */
import assert from 'node:assert/strict';

import {
  getInvoiceBalanceDue,
  isInvoiceFullyPaid,
  validateInvoicePaymentAmount,
} from './invoice-balance';

function testBalanceDue() {
  assert.equal(getInvoiceBalanceDue({ totalAmount: 100, amountPaid: 30 }), 70);
  assert.equal(getInvoiceBalanceDue({ totalAmount: 100, amountPaid: 100 }), 0);
}

function testFullyPaid() {
  assert.equal(isInvoiceFullyPaid({ totalAmount: 50, amountPaid: 50 }), true);
  assert.equal(isInvoiceFullyPaid({ totalAmount: 50, amountPaid: 49.99 }), false);
}

function testValidatePayment() {
  assert.throws(() =>
    validateInvoicePaymentAmount(0, { totalAmount: 100, amountPaid: 0 })
  );
  assert.throws(() =>
    validateInvoicePaymentAmount(101, { totalAmount: 100, amountPaid: 0 })
  );
  validateInvoicePaymentAmount(50, { totalAmount: 100, amountPaid: 0 });
}

function run() {
  testBalanceDue();
  testFullyPaid();
  testValidatePayment();
  console.log('invoice-balance: PASS');
}

run();
