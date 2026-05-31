import db from '@/database';
import { getAccount } from '@/services/accounts';
import type { Transaction } from '@/types';

function getLastYieldUpdateForAccount(accountId: number): string | null {
  const row = db.getFirstSync<{ lastUpdateAt: string }>(
    `SELECT COALESCE(MAX(createdAt), NULL) AS lastUpdateAt
     FROM transactions
     WHERE accountId = ?
       AND (
         transactionType = 'investment_yield'
         OR (transactionType = 'income' AND incomeType = 'investment_yield')
       )`,
    [accountId]
  );
  return row?.lastUpdateAt ?? null;
}

export function getAccountDetails(accountId: number): {
  account: NonNullable<ReturnType<typeof getAccount>>;
  lastYieldUpdateAt: string | null;
} {
  const account = getAccount(accountId);
  if (!account) throw new Error('Conta não encontrada.');
  const lastYieldUpdateAt = getLastYieldUpdateForAccount(accountId);
  return { account, lastYieldUpdateAt };
}

export function getRecentAccountTransactions(
  accountId: number,
  limit = 20
): Transaction[] {
  // Small, paged read used by detail screen.
  const rows = db.getAllSync<{
    id: number;
    accountId: number;
    type: 'income' | 'expense';
    transactionType: Transaction['transactionType'];
    affectsAnalytics: number;
    amount: number;
    description: string;
    createdAt: string;
    categoryId: number | null;
    transferGroupId: string | null;
    incomeType: Transaction['incomeType'] | null;
    investmentId: number | null;
  }>(
    `SELECT
      id, accountId, type, transactionType, affectsAnalytics, amount, description,
      createdAt, categoryId, transferGroupId, incomeType, investmentId
     FROM transactions
     WHERE accountId = ?
     ORDER BY createdAt DESC
     LIMIT ?`,
    [accountId, limit]
  );

  return rows.map((r) => ({
    id: r.id,
    accountId: r.accountId,
    type: r.type,
    transactionType: r.transactionType,
    affectsAnalytics: Boolean(r.affectsAnalytics),
    amount: r.amount,
    description: r.description,
    createdAt: r.createdAt,
    categoryId: r.categoryId ?? null,
    transferGroupId: r.transferGroupId ?? null,
    incomeType: r.incomeType ?? null,
    investmentId: r.investmentId ?? null,
  }));
}

