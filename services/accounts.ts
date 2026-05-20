import db from '@/database';
import { Account } from '@/types';
import { countCardsByAccount } from '@/services/creditCards';

const BALANCE_QUERY = `
  SELECT
    a.id,
    a.name,
    a.initialBalance,
    a.createdAt,
    a.initialBalance + COALESCE(
      SUM(CASE WHEN t.type = 'income' THEN t.amount
               WHEN t.type = 'expense' THEN -t.amount
               ELSE 0 END),
      0
    ) AS currentBalance
  FROM accounts a
  LEFT JOIN transactions t ON t.accountId = a.id
  GROUP BY a.id
`;

export function getAccounts(): Account[] {
  return db.getAllSync<Account>(`${BALANCE_QUERY} ORDER BY a.createdAt DESC`);
}

export function createAccount(name: string, initialBalance: number): Account {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    'INSERT INTO accounts (name, initialBalance, createdAt) VALUES (?, ?, ?)',
    [name, initialBalance, createdAt]
  );
  return {
    id: result.lastInsertRowId,
    name,
    initialBalance,
    currentBalance: initialBalance,
    createdAt,
  };
}

export function updateAccount(
  id: number,
  name: string,
  initialBalance: number
): void {
  db.runSync(
    'UPDATE accounts SET name = ?, initialBalance = ? WHERE id = ?',
    [name, initialBalance, id]
  );
}

export function deleteAccount(id: number): void {
  if (countCardsByAccount(id) > 0) {
    throw new Error(
      'Não é possível excluir: existem cartões vinculados a esta conta.'
    );
  }
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM transactions WHERE accountId = ?', [id]);
    db.runSync('DELETE FROM accounts WHERE id = ?', [id]);
  });
}

export function getTotalBalance(): number {
  const row = db.getFirstSync<{ total: number }>(`
    SELECT COALESCE(SUM(currentBalance), 0) AS total
    FROM (${BALANCE_QUERY})
  `);
  return row?.total ?? 0;
}
