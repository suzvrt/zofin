import db from '@/database';
import { createAccountTransaction } from '@/services/transactions';

export type InvestmentMovementType =
  | 'investment_yield'
  | 'investment_deposit'
  | 'investment_withdrawal';

export type RecordInvestmentMovementInput = {
  investmentId: number;
  accountId: number;
  movementType: InvestmentMovementType;
  amount: number;
  description: string;
  createdAt?: string;
};

/** Registra movimentação real no extrato (sem analytics de consumo). */
export function recordInvestmentMovement(
  input: RecordInvestmentMovementInput
): number {
  if (input.amount <= 0) throw new Error('Informe um valor válido.');

  const inv = db.getFirstSync<{ id: number; name: string; status: string }>(
    'SELECT id, name, status FROM investments WHERE id = ?',
    [input.investmentId]
  );
  if (!inv) throw new Error('Investimento não encontrado.');

  const account = db.getFirstSync<{ id: number }>(
    'SELECT id FROM accounts WHERE id = ?',
    [input.accountId]
  );
  if (!account) throw new Error('Conta destino não encontrada.');

  return createAccountTransaction({
    accountId: input.accountId,
    transactionType: input.movementType,
    amount: input.amount,
    description: input.description.trim(),
    createdAt: input.createdAt,
    affectsAnalytics: false,
    investmentId: input.investmentId,
  });
}

export function addRealizedYield(investmentId: number, yieldAmount: number): void {
  if (yieldAmount <= 0) return;
  db.runSync(
    `UPDATE investments SET realizedYield = COALESCE(realizedYield, 0) + ? WHERE id = ?`,
    [yieldAmount, investmentId]
  );
}

export function getInvestmentTransactionIds(investmentId: number): number[] {
  const rows = db.getAllSync<{ id: number }>(
    'SELECT id FROM transactions WHERE investmentId = ? ORDER BY createdAt DESC',
    [investmentId]
  );
  return rows.map((r) => r.id);
}
