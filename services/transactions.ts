import db from '@/database';
import { Transaction } from '@/types';

export function getTransactions(limit = 50): Transaction[] {
  return db.getAllSync<Transaction>(
    `SELECT t.*, a.name as accountName
     FROM transactions t
     LEFT JOIN accounts a ON t.accountId = a.id
     ORDER BY t.createdAt DESC
     LIMIT ?`,
    [limit]
  );
}

export function createTransaction(
  accountId: number,
  type: 'income' | 'expense',
  amount: number,
  description: string
): number {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    'INSERT INTO transactions (accountId, type, amount, description, createdAt) VALUES (?, ?, ?, ?, ?)',
    [accountId, type, amount, description, createdAt]
  );
  return result.lastInsertRowId;
}
