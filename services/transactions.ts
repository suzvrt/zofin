import db from '@/database';
import {
  defaultAffectsAnalytics,
  toBalanceDirection,
  type FinancialTransactionType,
} from '@/constants/financial-transaction';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';
import type { IncomeType } from '@/constants/income-type';
import { BalanceDirection, Transaction, TransactionType } from '@/types';

type TransactionRow = {
  id: number;
  accountId: number;
  accountName?: string;
  type: 'income' | 'expense';
  transactionType?: FinancialTransactionType;
  affectsAnalytics?: number;
  amount: number;
  description: string;
  createdAt: string;
  categoryId?: number | null;
  categoryName?: string;
  transferGroupId?: string | null;
  incomeType?: IncomeType | null;
  investmentId?: number | null;
  investmentName?: string;
};

function mapTransaction(row: TransactionRow): Transaction {
  const transactionType =
    row.transactionType ?? (row.type === 'income' ? 'income' : 'expense');
  return {
    id: row.id,
    accountId: row.accountId,
    accountName: row.accountName,
    type: row.type,
    transactionType,
    affectsAnalytics: Boolean(
      row.affectsAnalytics ?? defaultAffectsAnalytics(transactionType)
    ),
    amount: row.amount,
    description: row.description,
    createdAt: row.createdAt,
    categoryId: row.categoryId ?? null,
    categoryName: row.categoryName,
    transferGroupId: row.transferGroupId ?? null,
    incomeType: row.incomeType ?? null,
    investmentId: row.investmentId ?? null,
    investmentName: row.investmentName,
  };
}

function newTransferGroupId(): string {
  return `tr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getTransaction(id: number): Transaction | null {
  const row = db.getFirstSync<TransactionRow>(
    `SELECT t.*, a.name AS accountName, c.name AS categoryName, i.name AS investmentName
     FROM transactions t
     LEFT JOIN accounts a ON t.accountId = a.id
     LEFT JOIN categories c ON c.id = t.categoryId
     LEFT JOIN investments i ON i.id = t.investmentId
     WHERE t.id = ?`,
    [id]
  );
  return row ? mapTransaction(row) : null;
}

export function updateTransactionCategory(
  id: number,
  categoryId: number | null
): void {
  const txn = getTransaction(id);
  if (!txn) throw new Error('Transação não encontrada.');
  if (txn.transactionType !== 'expense') {
    throw new Error('Apenas despesas podem ser categorizadas.');
  }

  if (categoryId != null) {
    const cat = db.getFirstSync<{ id: number }>(
      'SELECT id FROM categories WHERE id = ? AND active = 1',
      [categoryId]
    );
    if (!cat) throw new Error('Categoria inválida.');
  }

  db.runSync('UPDATE transactions SET categoryId = ? WHERE id = ?', [
    categoryId,
    id,
  ]);
}

export function getTransactions(limit = 50): Transaction[] {
  const rows = db.getAllSync<TransactionRow>(
    `SELECT t.*, a.name AS accountName, c.name AS categoryName, i.name AS investmentName
     FROM transactions t
     LEFT JOIN accounts a ON t.accountId = a.id
     LEFT JOIN categories c ON c.id = t.categoryId
     LEFT JOIN investments i ON i.id = t.investmentId
     ORDER BY t.createdAt DESC
     LIMIT ?`,
    [limit]
  );
  return rows.map(mapTransaction);
}

export type CreateAccountTransactionInput = {
  accountId: number;
  transactionType: FinancialTransactionType;
  amount: number;
  description: string;
  createdAt?: string;
  categoryId?: number | null;
  /** Sobrescreve direção no extrato (obrigatório para transferências). */
  balanceDirection?: BalanceDirection;
  transferGroupId?: string | null;
  /** Sobrescreve regra padrão (ex.: migrações). */
  affectsAnalytics?: boolean;
  investmentId?: number | null;
  incomeType?: IncomeType | null;
};

export function createAccountTransaction(
  input: CreateAccountTransactionInput
): number {
  const { accountId, transactionType, amount, description } = input;
  const createdAt = input.createdAt ?? new Date().toISOString();
  const type =
    input.balanceDirection ?? toBalanceDirection(transactionType);
  const affectsAnalytics =
    input.affectsAnalytics ?? defaultAffectsAnalytics(transactionType);

  const categoryId =
    transactionType === 'expense' ? (input.categoryId ?? null) : null;

  const incomeType =
    transactionType === 'income' ? (input.incomeType ?? 'other') : null;

  const result = db.runSync(
    `INSERT INTO transactions
      (accountId, type, transactionType, affectsAnalytics, amount, description, createdAt, categoryId, transferGroupId, investmentId, incomeType)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      accountId,
      type,
      transactionType,
      affectsAnalytics ? 1 : 0,
      amount,
      description,
      createdAt,
      categoryId,
      input.transferGroupId ?? null,
      input.investmentId ?? null,
      incomeType,
    ]
  );
  notifyWealthDataChanged(createdAt);
  return result.lastInsertRowId;
}

/** Move saldo entre contas sem impactar gastos/receitas analíticos. */
export function createTransfer(
  fromAccountId: number,
  toAccountId: number,
  amount: number,
  description?: string
): { outId: number; inId: number } {
  if (fromAccountId === toAccountId) {
    throw new Error('Escolha contas diferentes para a transferência.');
  }
  if (amount <= 0) throw new Error('Informe um valor válido.');

  const from = db.getFirstSync<{ id: number; name: string }>(
    'SELECT id, name FROM accounts WHERE id = ?',
    [fromAccountId]
  );
  const to = db.getFirstSync<{ id: number; name: string }>(
    'SELECT id, name FROM accounts WHERE id = ?',
    [toAccountId]
  );
  if (!from || !to) throw new Error('Conta não encontrada.');

  const groupId = newTransferGroupId();
  const createdAt = new Date().toISOString();
  const customDesc = description?.trim();
  const outDesc = customDesc || `Transferência para ${to.name}`;
  const inDesc = customDesc || `Transferência de ${from.name}`;

  let outId = 0;
  let inId = 0;

  db.withTransactionSync(() => {
    outId = createAccountTransaction({
      accountId: fromAccountId,
      transactionType: 'transfer',
      balanceDirection: 'expense',
      amount,
      description: outDesc,
      createdAt,
      transferGroupId: groupId,
    });
    inId = createAccountTransaction({
      accountId: toAccountId,
      transactionType: 'transfer',
      balanceDirection: 'income',
      amount,
      description: inDesc,
      createdAt,
      transferGroupId: groupId,
    });
  });

  return { outId, inId };
}

/** Entrada/saída manual em conta — despesa ou receita analítica. */
export function createTransaction(
  accountId: number,
  type: TransactionType,
  amount: number,
  description: string,
  categoryId?: number | null,
  incomeType?: IncomeType | null,
  createdAt?: string
): number {
  const transactionType = type === 'income' ? 'income' : 'expense';
  return createAccountTransaction({
    accountId,
    transactionType,
    amount,
    description,
    categoryId: type === 'expense' ? categoryId : null,
    incomeType: type === 'income' ? (incomeType ?? 'other') : null,
    createdAt,
  });
}
