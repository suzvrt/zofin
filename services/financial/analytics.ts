import db from '@/database';
import type { IncomeType } from '@/constants/income-type';
import type { EconomicTransaction } from '@/types';
import {
  defaultAffectsAnalytics,
  type FinancialTransactionType,
} from '@/constants/financial-transaction';
import { filterForAnalytics, filterForGoals, isOutflowType } from '@/services/financial/filters';
import {
  filterRealizedLedger,
  todayDateSql,
} from '@/services/financial/ledger-timing';
import {
  buildLedgerFilterClauses,
  hasActiveTransactionFilters,
  type TransactionListFilters,
} from '@/services/financial/transaction-list-filters';

export type { TransactionListFilters } from '@/services/financial/transaction-list-filters';
export {
  DEFAULT_TRANSACTION_LIST_FILTERS,
  hasActiveTransactionFilters,
  countActiveSheetFilters,
  normalizeSearchTerm,
} from '@/services/financial/transaction-list-filters';

type AccountTxnRow = {
  id: number;
  accountId: number;
  accountName: string | null;
  type: 'income' | 'expense';
  transactionType: FinancialTransactionType;
  affectsAnalytics: number;
  amount: number;
  description: string;
  createdAt: string;
  categoryId: number | null;
  categoryName: string | null;
  incomeType: IncomeType | null;
  investmentId: number | null;
};

type CreditTxnRow = {
  id: number;
  creditCardId: number;
  description: string;
  amount: number;
  purchaseDate: string;
  installmentNumber: number;
  totalInstallments: number;
  categoryId: number | null;
  categoryName: string | null;
};

type LedgerRow = {
  ledgerSource: 'account' | 'credit_card';
  sourceId: number;
  accountId: number | null;
  accountName: string | null;
  balanceType: 'income' | 'expense' | null;
  transactionType: FinancialTransactionType | null;
  affectsAnalytics: number | null;
  amount: number;
  description: string;
  eventDate: string;
  categoryId: number | null;
  categoryName: string | null;
  incomeType: IncomeType | null;
  investmentId: number | null;
  creditCardId: number | null;
  installmentNumber: number | null;
  totalInstallments: number | null;
};

const ACCOUNT_SELECT = `
  SELECT t.id, t.accountId, a.name AS accountName, t.type, t.transactionType,
         t.affectsAnalytics, t.amount, t.description, t.createdAt, t.categoryId,
         c.name AS categoryName, t.incomeType, t.investmentId
  FROM transactions t
  LEFT JOIN accounts a ON a.id = t.accountId
  LEFT JOIN categories c ON c.id = t.categoryId`;

const CREDIT_SELECT = `
  SELECT ct.id, ct.creditCardId, ct.description, ct.amount, ct.purchaseDate,
         ct.installmentNumber, ct.totalInstallments,
         ct.categoryId, c.name AS categoryName
  FROM credit_transactions ct
  LEFT JOIN categories c ON c.id = ct.categoryId`;

function mapAccountRow(row: AccountTxnRow): EconomicTransaction {
  const transactionType = row.transactionType ?? (row.type as FinancialTransactionType);
  return {
    id: `account:${row.id}`,
    source: 'account',
    sourceId: row.id,
    transactionType,
    balanceDirection: row.type,
    affectsAnalytics: Boolean(row.affectsAnalytics),
    amount: row.amount,
    description: row.description,
    date: row.createdAt,
    accountId: row.accountId,
    accountName: row.accountName ?? undefined,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? undefined,
    incomeType: row.incomeType ?? null,
    investmentId: row.investmentId ?? null,
  };
}

function mapCreditRow(row: CreditTxnRow): EconomicTransaction {
  return {
    id: `credit:${row.id}`,
    source: 'credit_card',
    sourceId: row.id,
    transactionType: 'credit_card_purchase',
    balanceDirection: 'expense',
    affectsAnalytics: defaultAffectsAnalytics('credit_card_purchase'),
    amount: row.amount,
    description: row.description,
    date: row.purchaseDate,
    creditCardId: row.creditCardId,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? undefined,
    installmentNumber: row.installmentNumber,
    totalInstallments: row.totalInstallments,
  };
}

function mapLedgerRow(row: LedgerRow): EconomicTransaction {
  if (row.ledgerSource === 'account') {
    const transactionType =
      row.transactionType ?? (row.balanceType as FinancialTransactionType);
    return {
      id: `account:${row.sourceId}`,
      source: 'account',
      sourceId: row.sourceId,
      transactionType,
      balanceDirection: row.balanceType ?? 'expense',
      affectsAnalytics: Boolean(row.affectsAnalytics),
      amount: row.amount,
      description: row.description,
      date: row.eventDate,
      accountId: row.accountId ?? undefined,
      accountName: row.accountName ?? undefined,
      categoryId: row.categoryId,
      categoryName: row.categoryName ?? undefined,
      incomeType: row.incomeType ?? null,
      investmentId: row.investmentId ?? null,
    };
  }

  return {
    id: `credit:${row.sourceId}`,
    source: 'credit_card',
    sourceId: row.sourceId,
    transactionType: 'credit_card_purchase',
    balanceDirection: 'expense',
    affectsAnalytics: defaultAffectsAnalytics('credit_card_purchase'),
    amount: row.amount,
    description: row.description,
    date: row.eventDate,
    creditCardId: row.creditCardId ?? undefined,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? undefined,
    installmentNumber: row.installmentNumber ?? undefined,
    totalInstallments: row.totalInstallments ?? undefined,
  };
}

export type AnalyticsPeriod = {
  start: string;
  end: string;
};

export type EconomicTransactionsQuery = {
  period?: AnalyticsPeriod;
  limit?: number;
  filters?: TransactionListFilters;
};

function normalizeEconomicQuery(
  arg?: AnalyticsPeriod | EconomicTransactionsQuery
): EconomicTransactionsQuery {
  if (!arg) return {};
  if ('start' in arg && 'end' in arg) return { period: arg };
  return arg;
}

function periodBounds(period: AnalyticsPeriod): [string, string] {
  return [period.start.slice(0, 10), period.end.slice(0, 10)];
}

function mergeSortedByDate(
  account: EconomicTransaction[],
  credit: EconomicTransaction[]
): EconomicTransaction[] {
  const merged: EconomicTransaction[] = [];
  let i = 0;
  let j = 0;

  while (i < account.length && j < credit.length) {
    const aTime = new Date(account[i].date).getTime();
    const bTime = new Date(credit[j].date).getTime();
    if (aTime >= bTime) {
      merged.push(account[i++]);
    } else {
      merged.push(credit[j++]);
    }
  }

  while (i < account.length) merged.push(account[i++]);
  while (j < credit.length) merged.push(credit[j++]);
  return merged;
}

function fetchAccountTransactions(period?: AnalyticsPeriod): EconomicTransaction[] {
  if (period) {
    const [start, end] = periodBounds(period);
    const rows = db.getAllSync<AccountTxnRow>(
      `${ACCOUNT_SELECT}
       WHERE date(t.createdAt) >= date(?) AND date(t.createdAt) <= date(?)
       ORDER BY t.createdAt DESC`,
      [start, end]
    );
    return rows.map(mapAccountRow);
  }

  const rows = db.getAllSync<AccountTxnRow>(
    `${ACCOUNT_SELECT}
     ORDER BY t.createdAt DESC`
  );
  return rows.map(mapAccountRow);
}

function fetchCreditTransactions(period?: AnalyticsPeriod): EconomicTransaction[] {
  if (period) {
    const [start, end] = periodBounds(period);
    const rows = db.getAllSync<CreditTxnRow>(
      `${CREDIT_SELECT}
       WHERE date(ct.purchaseDate) >= date(?) AND date(ct.purchaseDate) <= date(?)
       ORDER BY ct.purchaseDate DESC`,
      [start, end]
    );
    return rows.map(mapCreditRow);
  }

  const rows = db.getAllSync<CreditTxnRow>(
    `${CREDIT_SELECT}
     ORDER BY ct.purchaseDate DESC`
  );
  return rows.map(mapCreditRow);
}

/** Top N eventos já realizados (conta + parcelas com data ≤ hoje). */
function fetchRealizedEconomicTransactionsLimited(
  period: AnalyticsPeriod | undefined,
  limit: number,
  filters?: TransactionListFilters
): EconomicTransaction[] {
  const today = todayDateSql();
  const built = buildLedgerFilterClauses(filters ?? {}, { todaySql: today, period });
  const params: (string | number)[] = [
    ...built.account.params,
    ...(built.includeCreditBranch ? built.credit.params : []),
    limit,
  ];

  const creditUnion = built.includeCreditBranch
    ? `UNION ALL
     SELECT
       'credit_card' AS ledgerSource,
       ct.id AS sourceId,
       NULL AS accountId,
       NULL AS accountName,
       'expense' AS balanceType,
       'credit_card_purchase' AS transactionType,
       NULL AS affectsAnalytics,
       ct.amount,
       ct.description,
       ct.purchaseDate AS eventDate,
       ct.categoryId,
       c.name AS categoryName,
       NULL AS incomeType,
       NULL AS investmentId,
       ct.creditCardId,
       ct.installmentNumber,
       ct.totalInstallments
     FROM credit_transactions ct
     LEFT JOIN categories c ON c.id = ct.categoryId
     ${built.creditJoin}
     ${built.credit.sql}`
    : '';

  const rows = db.getAllSync<LedgerRow>(
    `SELECT
       'account' AS ledgerSource,
       t.id AS sourceId,
       t.accountId,
       a.name AS accountName,
       t.type AS balanceType,
       t.transactionType,
       t.affectsAnalytics,
       t.amount,
       t.description,
       t.createdAt AS eventDate,
       t.categoryId,
       c.name AS categoryName,
       t.incomeType,
       t.investmentId,
       NULL AS creditCardId,
       NULL AS installmentNumber,
       NULL AS totalInstallments
     FROM transactions t
     LEFT JOIN accounts a ON a.id = t.accountId
     LEFT JOIN categories c ON c.id = t.categoryId
     ${built.account.sql}
     ${creditUnion}
     ORDER BY eventDate DESC
     LIMIT ?`,
    params
  );

  return rows.map(mapLedgerRow);
}

function countRealizedAccountTransactions(
  period: AnalyticsPeriod | undefined,
  filters?: TransactionListFilters
): number {
  const built = buildLedgerFilterClauses(filters ?? {}, {
    todaySql: todayDateSql(),
    period,
  });
  const row = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM transactions t
     ${built.account.sql}`,
    built.account.params
  );
  return row?.count ?? 0;
}

function countRealizedCreditTransactions(
  period: AnalyticsPeriod | undefined,
  filters?: TransactionListFilters
): number {
  const built = buildLedgerFilterClauses(filters ?? {}, {
    todaySql: todayDateSql(),
    period,
  });
  if (!built.includeCreditBranch) return 0;

  const row = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM credit_transactions ct
     ${built.creditJoin}
     ${built.credit.sql}`,
    built.credit.params
  );
  return row?.count ?? 0;
}

/** Total de eventos realizados com os mesmos filtros da lista paginada. */
export function getFilteredEconomicTransactionCount(
  queryArg?: AnalyticsPeriod | EconomicTransactionsQuery
): number {
  const { period, filters } = normalizeEconomicQuery(queryArg);
  const effectiveFilters = filters ?? {};
  if (!period && !hasActiveTransactionFilters(effectiveFilters)) {
    return getEconomicTransactionCount();
  }
  return (
    countRealizedAccountTransactions(period, filters) +
    countRealizedCreditTransactions(period, filters)
  );
}

/** Parcelas de cartão com data de compra futura (ainda não no extrato). */
function fetchFutureCreditTransactionsLimited(limit: number): EconomicTransaction[] {
  const today = todayDateSql();
  const rows = db.getAllSync<CreditTxnRow>(
    `${CREDIT_SELECT}
     WHERE date(ct.purchaseDate) > date(?)
     ORDER BY ct.purchaseDate ASC
     LIMIT ?`,
    [today, limit]
  );
  return rows.map(mapCreditRow);
}

/**
 * Ledger unificado: conta (cash) + compras no cartão.
 * Com `period`, filtra no SQL. Com `limit`, usa UNION + ORDER BY + LIMIT.
 */
export function getEconomicTransactions(
  queryArg?: AnalyticsPeriod | EconomicTransactionsQuery
): EconomicTransaction[] {
  const { period, limit, filters } = normalizeEconomicQuery(queryArg);

  if (limit != null && limit > 0) {
    return fetchRealizedEconomicTransactionsLimited(period, limit, filters);
  }

  return filterRealizedLedger(
    mergeSortedByDate(
      fetchAccountTransactions(period),
      fetchCreditTransactions(period)
    )
  );
}

/** Lista para extrato: apenas movimentações já ocorridas. */
export function getRealizedEconomicTransactions(
  queryArg?: AnalyticsPeriod | EconomicTransactionsQuery
): EconomicTransaction[] {
  return getEconomicTransactions(queryArg);
}

export function getFutureCreditTransactions(
  query?: { limit?: number }
): EconomicTransaction[] {
  const limit = query?.limit;
  if (limit != null && limit > 0) {
    return fetchFutureCreditTransactionsLimited(limit);
  }

  const today = todayDateSql();
  const rows = db.getAllSync<CreditTxnRow>(
    `${CREDIT_SELECT}
     WHERE date(ct.purchaseDate) > date(?)
     ORDER BY ct.purchaseDate ASC`,
    [today]
  );
  return rows.map(mapCreditRow);
}

export function getAnalyticsTransactions(
  period?: AnalyticsPeriod
): EconomicTransaction[] {
  return filterForAnalytics(getEconomicTransactions(period));
}

export function getGoalTransactions(period?: AnalyticsPeriod): EconomicTransaction[] {
  const base = getEconomicTransactions(period ?? {});
  return filterForGoals(base);
}

export type SpendingSummary = {
  totalExpenses: number;
  totalIncome: number;
  net: number;
  transactionCount: number;
};

export function getSpendingSummary(period?: AnalyticsPeriod): SpendingSummary {
  const items = getAnalyticsTransactions(period);
  let totalExpenses = 0;
  let totalIncome = 0;

  for (const item of items) {
    if (item.transactionType === 'income') {
      totalIncome += item.amount;
    } else if (isOutflowType(item.transactionType) && item.transactionType !== 'invoice_payment') {
      totalExpenses += item.amount;
    }
  }

  return {
    totalExpenses,
    totalIncome,
    net: totalIncome - totalExpenses,
    transactionCount: items.length,
  };
}

/** Início e fim do mês civil (ISO date, YYYY-MM-DD). */
export function getCurrentMonthPeriod(reference = new Date()): AnalyticsPeriod {
  const y = reference.getFullYear();
  const m = reference.getMonth();
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

export function getCurrentMonthSpending(): SpendingSummary {
  return getSpendingSummary(getCurrentMonthPeriod());
}

/** Total de eventos já realizados no ledger (conta + parcelas com data ≤ hoje). */
export function getEconomicTransactionCount(): number {
  const today = todayDateSql();
  const accountCount = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM transactions'
  );
  const creditCount = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM credit_transactions
     WHERE date(purchaseDate) <= date(?)`,
    [today]
  );
  return (accountCount?.count ?? 0) + (creditCount?.count ?? 0);
}

export function getFutureCreditTransactionCount(): number {
  const today = todayDateSql();
  const row = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM credit_transactions
     WHERE date(purchaseDate) > date(?)`,
    [today]
  );
  return row?.count ?? 0;
}

export function getRecentEconomicActivity(limit: number): EconomicTransaction[] {
  return getRealizedEconomicTransactions({ limit });
}
