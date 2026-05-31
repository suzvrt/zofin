import db from '@/database';
import { Account, AccountInput, AccountType } from '@/types';
import { countCardsByAccount } from '@/services/creditCards';
import { getCdiAnnualRate } from '@/services/investment-settings';
import {
  estimateDailyYield,
  estimateMonthlyYield,
  isYieldConfigured,
} from '@/utils/account-yield-calculations';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';

type AccountRow = {
  id: number;
  name: string;
  initialBalance: number;
  currentBalance: number;
  createdAt: string;
  accountType: AccountType;
  yieldType: Account['yieldType'];
  percentageOfCDI: number | null;
  fixedAnnualRate: number | null;
};

const BALANCE_QUERY = `
  SELECT
    a.id,
    a.name,
    a.initialBalance,
    a.createdAt,
    COALESCE(a.accountType, 'transactional') AS accountType,
    a.yieldType,
    a.percentageOfCDI,
    a.fixedAnnualRate,
    a.initialBalance + COALESCE(
      SUM(CASE
        WHEN t.type = 'income' THEN t.amount
        WHEN t.type = 'expense' THEN -t.amount
        ELSE 0
      END),
      0
    ) AS currentBalance
  FROM accounts a
  LEFT JOIN transactions t ON t.accountId = a.id
  GROUP BY a.id
`;

function enrich(row: AccountRow): Account {
  const cdi = getCdiAnnualRate();
  const config = {
    accountType: row.accountType ?? 'transactional',
    yieldType: row.yieldType,
    percentageOfCDI: row.percentageOfCDI,
    fixedAnnualRate: row.fixedAnnualRate,
  };
  const yieldEnabled = isYieldConfigured(config);

  return {
    id: row.id,
    name: row.name,
    initialBalance: row.initialBalance,
    currentBalance: row.currentBalance,
    createdAt: row.createdAt,
    accountType: config.accountType,
    yieldEnabled,
    yieldType: row.yieldType,
    percentageOfCDI: row.percentageOfCDI,
    fixedAnnualRate: row.fixedAnnualRate,
    estimatedDailyYield: yieldEnabled
      ? estimateDailyYield(row.currentBalance, config, cdi)
      : 0,
    estimatedMonthlyYield: yieldEnabled
      ? estimateMonthlyYield(row.currentBalance, config, cdi)
      : 0,
  };
}

export function getAccounts(): Account[] {
  const rows = db.getAllSync<AccountRow>(
    `${BALANCE_QUERY} ORDER BY a.createdAt DESC`
  );
  return rows.map(enrich);
}

export function getAccount(id: number): Account | null {
  const row = db.getFirstSync<AccountRow>(
    `${BALANCE_QUERY} HAVING a.id = ?`,
    [id]
  );
  return row ? enrich(row) : null;
}

function normalizeYieldFields(input: AccountInput): {
  yieldType: Account['yieldType'];
  percentageOfCDI: number | null;
  fixedAnnualRate: number | null;
} {
  if (input.accountType !== 'yield_account') {
    return { yieldType: null, percentageOfCDI: null, fixedAnnualRate: null };
  }

  if (input.yieldType === 'cdi_percent') {
    return {
      yieldType: 'cdi_percent',
      percentageOfCDI: input.percentageOfCDI ?? null,
      fixedAnnualRate: null,
    };
  }

  if (input.yieldType === 'fixed_annual') {
    const rate = input.fixedAnnualRate;
    const normalized =
      rate != null && rate > 1 ? rate / 100 : rate ?? null;
    return {
      yieldType: 'fixed_annual',
      percentageOfCDI: null,
      fixedAnnualRate: normalized,
    };
  }

  return { yieldType: null, percentageOfCDI: null, fixedAnnualRate: null };
}

export function createAccount(input: AccountInput): Account {
  const createdAt = new Date().toISOString();
  const yieldFields = normalizeYieldFields(input);

  const result = db.runSync(
    `INSERT INTO accounts
      (name, initialBalance, createdAt, accountType, yieldType, percentageOfCDI, fixedAnnualRate)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.initialBalance,
      createdAt,
      input.accountType,
      yieldFields.yieldType,
      yieldFields.percentageOfCDI,
      yieldFields.fixedAnnualRate,
    ]
  );

  const account = getAccount(result.lastInsertRowId)!;
  notifyWealthDataChanged(createdAt);
  return account;
}

export function updateAccount(id: number, input: AccountInput): void {
  const yieldFields = normalizeYieldFields(input);
  db.runSync(
    `UPDATE accounts SET
      name = ?, initialBalance = ?, accountType = ?,
      yieldType = ?, percentageOfCDI = ?, fixedAnnualRate = ?
     WHERE id = ?`,
    [
      input.name.trim(),
      input.initialBalance,
      input.accountType,
      yieldFields.yieldType,
      yieldFields.percentageOfCDI,
      yieldFields.fixedAnnualRate,
      id,
    ]
  );
  const account = getAccount(id);
  notifyWealthDataChanged(account?.createdAt);
}

export function deleteAccount(id: number): void {
  if (countCardsByAccount(id) > 0) {
    throw new Error(
      'Não é possível excluir: existem cartões vinculados a esta conta.'
    );
  }
  const account = getAccount(id);
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM transactions WHERE accountId = ?', [id]);
    db.runSync('DELETE FROM accounts WHERE id = ?', [id]);
  });
  notifyWealthDataChanged(account?.createdAt);
}

export function getTotalBalance(): number {
  const row = db.getFirstSync<{ total: number }>(`
    SELECT COALESCE(SUM(currentBalance), 0) AS total
    FROM (${BALANCE_QUERY})
  `);
  return row?.total ?? 0;
}

/** Sum of estimated monthly yield — projection only, not added to balance. */
export function getTotalEstimatedMonthlyYield(): number {
  return getAccounts().reduce(
    (sum, acc) => sum + (acc.estimatedMonthlyYield ?? 0),
    0
  );
}
