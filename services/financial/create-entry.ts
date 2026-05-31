import type { IncomeType } from '@/constants/income-type';
import type { PaymentMethod } from '@/constants/payment-method';
import { requiresAccount, requiresCreditCard } from '@/constants/payment-method';
import {
  createCreditPurchase,
  createExistingInstallmentPlan,
} from '@/services/creditTransactions';
import { createIncomeTransaction } from '@/services/income-services';
import { createTransaction, createTransfer } from '@/services/transactions';
import type { TransactionType } from '@/types';

export type FinancialEntryMode = TransactionType | 'transfer';

export type CreateFinancialEntryInput = {
  mode: FinancialEntryMode;
  amount: number;
  description: string;
  categoryId?: number | null;
  paymentMethod?: PaymentMethod;
  accountId?: number;
  fromAccountId?: number;
  toAccountId?: number;
  creditCardId?: number;
  installments?: number;
  purchaseDate?: string;
  /** Data do lançamento em conta (createdAt). */
  transactionDate?: string;
  /** Parcelamento já em andamento — gera só parcelas futuras. */
  existingInstallmentPlan?: {
    totalInstallments: number;
    remainingInstallments: number;
  };
  incomeType?: IncomeType;
  investmentId?: number | null;
};

export type CreateFinancialEntryResult =
  | { kind: 'account'; transactionId: number }
  | { kind: 'transfer'; outId: number; inId: number }
  | { kind: 'credit'; installmentGroupId: string };

export function validateCreateFinancialEntry(
  input: CreateFinancialEntryInput
): string | null {
  if (input.amount <= 0) return 'Informe um valor válido.';
  if (input.mode === 'transfer') {
    if (!input.fromAccountId || !input.toAccountId) {
      return 'Selecione as contas de origem e destino.';
    }
    if (input.fromAccountId === input.toAccountId) {
      return 'Escolha contas diferentes para transferir.';
    }
    return null;
  }

  if (!input.description.trim()) return 'Informe uma descrição.';

  if (input.mode === 'income') {
    if (!input.accountId) return 'Selecione uma conta.';
    return null;
  }

  const method = input.paymentMethod ?? 'debit_account';

  if (requiresCreditCard(method)) {
    if (!input.creditCardId) return 'Selecione um cartão.';
    if (input.existingInstallmentPlan) {
      const { totalInstallments, remainingInstallments } = input.existingInstallmentPlan;
      if (remainingInstallments < 1 || remainingInstallments > totalInstallments) {
        return 'Parcelas totais e restantes inválidas.';
      }
    } else {
      const count = Math.max(1, Math.floor(input.installments ?? 1));
      if (count < 1) return 'Informe o número de parcelas.';
    }
    return null;
  }

  if (requiresAccount(method) && !input.accountId) {
    return 'Selecione uma conta.';
  }

  return null;
}

/**
 * Ponto único de criação financeira: conta, transferência ou compra no cartão.
 * PIX e dinheiro são despesas em conta (sem tipo financeiro extra).
 */
export function createFinancialEntry(
  input: CreateFinancialEntryInput
): CreateFinancialEntryResult {
  const error = validateCreateFinancialEntry(input);
  if (error) throw new Error(error);

  const description = input.description.trim();

  if (input.mode === 'transfer') {
    const { outId, inId } = createTransfer(
      input.fromAccountId!,
      input.toAccountId!,
      input.amount,
      description || undefined
    );
    return { kind: 'transfer', outId, inId };
  }

  if (input.mode === 'income') {
    const transactionId = createIncomeTransaction({
      accountId: input.accountId!,
      amount: input.amount,
      description,
      incomeType: input.incomeType ?? 'other',
      investmentId: input.investmentId,
    });
    return { kind: 'account', transactionId };
  }

  const method = input.paymentMethod ?? 'debit_account';

  if (requiresCreditCard(method)) {
    const purchaseDate = input.purchaseDate ?? new Date().toISOString();
    const groupId = input.existingInstallmentPlan
      ? createExistingInstallmentPlan({
          creditCardId: input.creditCardId!,
          description,
          totalAmount: input.amount,
          totalInstallments: input.existingInstallmentPlan.totalInstallments,
          remainingInstallments: input.existingInstallmentPlan.remainingInstallments,
          approximatePurchaseDate: purchaseDate,
          categoryId: input.categoryId ?? null,
        })
      : createCreditPurchase({
          creditCardId: input.creditCardId!,
          description,
          totalAmount: input.amount,
          purchaseDate,
          installments: Math.max(1, Math.floor(input.installments ?? 1)),
          categoryId: input.categoryId ?? null,
        });
    return { kind: 'credit', installmentGroupId: groupId };
  }

  const transactionId = createTransaction(
    input.accountId!,
    'expense',
    input.amount,
    description,
    input.categoryId ?? null,
    undefined,
    input.transactionDate
  );
  return { kind: 'account', transactionId };
}
