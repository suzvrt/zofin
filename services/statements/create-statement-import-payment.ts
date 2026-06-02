import db from '@/database';
import { getCreditCard } from '@/services/creditCards';
import { markInvoicePaidHistorically } from '@/services/invoices';
import { createStatement } from '@/services/statements/create-statement';
import { getCompetenceForPurchase } from '@/utils/billing';

export type StatementImportPaymentInput = {
  creditCardId: number;
  paymentDate: string;
  /** Valor positivo do pagamento (módulo). */
  amount: number;
};

/**
 * Registra pagamento histórico de fatura (importação Itaú).
 * Marca como paga a competência derivada da data do pagamento, sem débito em conta.
 */
export function createStatementImportPayment(
  input: StatementImportPaymentInput
): void {
  const card = getCreditCard(input.creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');
  if (!card.active) throw new Error('Cartão inativo.');

  const amount = Math.abs(input.amount);
  if (amount <= 0) throw new Error('Valor de pagamento inválido.');

  const competence = getCompetenceForPurchase(
    new Date(input.paymentDate),
    card.closingDay
  );

  const invoice = createStatement(input.creditCardId, competence);

  const existingPaid = db.getFirstSync<{ status: string }>(
    `SELECT status FROM invoices WHERE id = ?`,
    [invoice.id]
  );
  if (existingPaid?.status === 'paid') {
    return;
  }

  markInvoicePaidHistorically(invoice.id);
}
