import db from '@/database';
import type { PaymentSettlementType } from '@/constants/payment-settlement';
import { affectsBankBalance, calculateCashImpact } from '@/constants/payment-settlement';

export { calculateCashImpact } from '@/constants/payment-settlement';
import {
  createCreditPurchase,
  deleteInstallmentGroup,
} from '@/services/creditTransactions';
import { getCreditCard } from '@/services/creditCards';
import { createTransaction } from '@/services/transactions';

export type SettleBillWithAccountInput = {
  accountId: number;
  amount: number;
  description: string;
  categoryId?: number | null;
  settlementType?: Exclude<PaymentSettlementType, 'credit_card'>;
  createdAt?: string;
};

export type SettleBillWithCreditCardInput = {
  creditCardId: number;
  amount: number;
  description: string;
  categoryId?: number | null;
  purchaseDate?: string;
  installments?: number;
};

export type SettleRecurringBillInput = {
  instanceId: number;
  templateName: string;
  competence: string;
  amount: number;
  settlementType: PaymentSettlementType;
  accountId?: number;
  creditCardId?: number;
  categoryId?: number | null;
  purchaseDate?: string;
  installments?: number;
};

export type BillSettlementResult =
  | { kind: 'account'; transactionId: number; settlementType: PaymentSettlementType }
  | { kind: 'credit_card'; installmentGroupId: string; creditCardId: number };

/** Cria compra no cartão a partir de uma conta quitada — gasto econômico imediato, sem caixa. */
export function createCreditCardPaymentFromBill(
  input: SettleBillWithCreditCardInput
): string {
  const card = getCreditCard(input.creditCardId);
  if (!card) throw new Error('Cartão não encontrado.');
  if (!card.active) throw new Error('Cartão inativo.');
  if (input.amount <= 0) throw new Error('Valor inválido.');

  const purchaseDate = input.purchaseDate ?? new Date().toISOString();

  return createCreditPurchase({
    creditCardId: input.creditCardId,
    description: input.description.trim(),
    totalAmount: input.amount,
    purchaseDate,
    installments: input.installments ?? 1,
    categoryId: input.categoryId,
  });
}

/** Quita obrigação via cartão — transfere para a fatura, sem movimentar conta bancária. */
export function settleBillWithCreditCard(
  input: SettleBillWithCreditCardInput
): { installmentGroupId: string; creditCardId: number } {
  const groupId = createCreditCardPaymentFromBill(input);
  return { installmentGroupId: groupId, creditCardId: input.creditCardId };
}

/** Quita obrigação com débito em conta — impacta saldo e analytics. */
export function settleBillWithAccount(
  input: SettleBillWithAccountInput
): { transactionId: number; settlementType: PaymentSettlementType } {
  const settlementType = input.settlementType ?? 'debit_account';
  if (!affectsBankBalance(settlementType)) {
    throw new Error('Tipo de liquidação inválido para débito em conta.');
  }
  if (calculateCashImpact(settlementType) !== 1) {
    throw new Error('Liquidação não movimenta caixa.');
  }

  const txnId = createTransaction(
    input.accountId,
    'expense',
    input.amount,
    input.description,
    input.categoryId,
    undefined,
    input.createdAt
  );

  return { transactionId: txnId, settlementType };
}

/**
 * Liquida instância de conta recorrente.
 * Cartão: cria credit_card_purchase (via credit_transactions), sem transactionId.
 * Conta: cria expense na conta vinculada.
 */
export function settleRecurringBillInstance(
  input: SettleRecurringBillInput
): BillSettlementResult {
  const description = `${input.templateName} · ${input.competence}`;
  let paidAt = new Date().toISOString();

  if (input.settlementType === 'credit_card') {
    if (!input.creditCardId) {
      throw new Error('Selecione um cartão de crédito.');
    }

    const creditResult = settleBillWithCreditCard({
      creditCardId: input.creditCardId,
      amount: input.amount,
      description,
      categoryId: input.categoryId,
      purchaseDate: input.purchaseDate,
      installments: input.installments,
    });

    db.runSync(
      `UPDATE recurring_bill_instances
       SET status = 'paid',
           paidAt = ?,
           transactionId = NULL,
           paymentSettlementType = 'credit_card',
           creditCardId = ?,
           installmentGroupId = ?
       WHERE id = ?`,
      [
        paidAt,
        creditResult.creditCardId,
        creditResult.installmentGroupId,
        input.instanceId,
      ]
    );

    return {
      kind: 'credit_card',
      installmentGroupId: creditResult.installmentGroupId,
      creditCardId: creditResult.creditCardId,
    };
  }

  const accountId = input.accountId;
  if (!accountId) {
    throw new Error('Selecione uma conta para o pagamento.');
  }

  paidAt = new Date().toISOString();
  const txnResult = settleBillWithAccount({
    accountId,
    amount: input.amount,
    description,
    categoryId: input.categoryId,
    settlementType: input.settlementType as Exclude<
      PaymentSettlementType,
      'credit_card'
    >,
    createdAt: paidAt,
  });

  db.runSync(
    `UPDATE recurring_bill_instances
     SET status = 'paid',
         paidAt = ?,
         transactionId = ?,
         paymentSettlementType = ?,
         creditCardId = NULL,
         installmentGroupId = NULL
     WHERE id = ?`,
    [paidAt, txnResult.transactionId, txnResult.settlementType, input.instanceId]
  );

  return {
    kind: 'account',
    transactionId: txnResult.transactionId,
    settlementType: txnResult.settlementType,
  };
}

/** Reverte pagamento feito via cartão — remove compra da fatura. */
export function revertCreditCardBillSettlement(instanceId: number): void {
  const row = db.getFirstSync<{
    id: number;
    templateId: number;
    dueDate: string;
    installmentGroupId: string | null;
    paymentSettlementType: string | null;
  }>(
    `SELECT id, templateId, dueDate, installmentGroupId, paymentSettlementType
     FROM recurring_bill_instances WHERE id = ?`,
    [instanceId]
  );

  if (!row) throw new Error('Conta não encontrada.');
  if (row.paymentSettlementType !== 'credit_card' || !row.installmentGroupId) {
    throw new Error('Esta competência não foi paga via cartão.');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(row.dueDate);
  due.setHours(0, 0, 0, 0);
  const newStatus = due < today ? 'overdue' : 'pending';

  db.withTransactionSync(() => {
    deleteInstallmentGroup(row.installmentGroupId!);
    db.runSync(
      `UPDATE recurring_bill_instances
       SET status = ?,
           paidAt = NULL,
           transactionId = NULL,
           paymentSettlementType = NULL,
           creditCardId = NULL,
           installmentGroupId = NULL
       WHERE id = ?`,
      [newStatus, instanceId]
    );
  });
}
