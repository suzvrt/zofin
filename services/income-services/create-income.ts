import type { IncomeType } from '@/constants/income-type';
import { incomeTypeSupportsInvestmentLink } from '@/constants/income-type';
import db from '@/database';
import { createAccountTransaction } from '@/services/transactions';

export type CreateIncomeTransactionInput = {
  accountId: number;
  amount: number;
  description: string;
  incomeType: IncomeType;
  investmentId?: number | null;
  createdAt?: string;
};

function assertInvestmentLink(input: CreateIncomeTransactionInput): void {
  if (!input.investmentId) return;

  const inv = db.getFirstSync<{ id: number; status: string }>(
    'SELECT id, status FROM investments WHERE id = ?',
    [input.investmentId]
  );
  if (!inv) throw new Error('Investimento não encontrado.');
}

/**
 * Registra entrada financeira classificada (receita / renda).
 * Afeta saldo e analytics de receita; não entra em metas de gasto.
 */
export function createIncomeTransaction(input: CreateIncomeTransactionInput): number {
  if (input.amount <= 0) throw new Error('Informe um valor válido.');
  if (!input.description.trim()) throw new Error('Informe uma descrição.');

  if (
    input.investmentId &&
    !incomeTypeSupportsInvestmentLink(input.incomeType)
  ) {
    throw new Error('Este tipo de entrada não aceita vínculo com investimento.');
  }

  assertInvestmentLink(input);

  return createAccountTransaction({
    accountId: input.accountId,
    transactionType: 'income',
    amount: input.amount,
    description: input.description.trim(),
    createdAt: input.createdAt,
    incomeType: input.incomeType,
    investmentId: input.investmentId ?? null,
  });
}

/** Atalho para rendimento vinculado a investimento (lançamento manual agregado). */
export function createInvestmentYield(input: {
  accountId: number;
  amount: number;
  description: string;
  investmentId?: number | null;
  createdAt?: string;
}): number {
  return createIncomeTransaction({
    ...input,
    incomeType: 'investment_yield',
  });
}
