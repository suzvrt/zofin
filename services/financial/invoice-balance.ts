import type { Invoice } from '@/types';

const BALANCE_EPSILON = 0.005;

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getInvoiceAmountPaid(invoice: Pick<Invoice, 'amountPaid'>): number {
  return roundMoney(invoice.amountPaid ?? 0);
}

export function getInvoiceBalanceDue(
  invoice: Pick<Invoice, 'totalAmount' | 'amountPaid'>
): number {
  const total = roundMoney(invoice.totalAmount ?? 0);
  const paid = getInvoiceAmountPaid(invoice);
  return roundMoney(Math.max(0, total - paid));
}

export function isInvoiceFullyPaid(
  invoice: Pick<Invoice, 'totalAmount' | 'amountPaid'>
): boolean {
  const total = roundMoney(invoice.totalAmount ?? 0);
  if (total <= 0) return getInvoiceAmountPaid(invoice) > 0;
  return getInvoiceBalanceDue(invoice) <= BALANCE_EPSILON;
}

export function validateInvoicePaymentAmount(
  paymentAmount: number,
  invoice: Pick<Invoice, 'totalAmount' | 'amountPaid'>
): void {
  if (paymentAmount <= 0) {
    throw new Error('Informe um valor maior que zero.');
  }
  const remaining = getInvoiceBalanceDue(invoice);
  if (remaining <= 0) {
    throw new Error('Fatura já está quitada.');
  }
  if (paymentAmount > remaining + BALANCE_EPSILON) {
    throw new Error(
      `O valor não pode exceder o saldo em aberto (${remaining.toFixed(2).replace('.', ',')}).`
    );
  }
}
