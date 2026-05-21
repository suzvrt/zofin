import db from '@/database';
import type { IncomeType } from '@/constants/income-type';
import type { EconomicTransaction } from '@/types';
import {
  defaultAffectsAnalytics,
  type FinancialTransactionType,
} from '@/constants/financial-transaction';
import { filterForAnalytics, filterForGoals, isOutflowType } from '@/services/financial/filters';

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
  incomeType: IncomeType | null;
  investmentId: number | null;
};

type CreditTxnRow = {
  id: number;
  creditCardId: number;
  description: string;
  amount: number;
  purchaseDate: string;
  categoryId: number | null;
};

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
  };
}

export type AnalyticsPeriod = {
  start: string;
  end: string;
};

function inPeriod(date: string, period?: AnalyticsPeriod): boolean {
  if (!period) return true;
  const d = date.slice(0, 10);
  return d >= period.start.slice(0, 10) && d <= period.end.slice(0, 10);
}

/** Ledger unificado: conta (cash) + compras no cartão. */
export function getEconomicTransactions(period?: AnalyticsPeriod): EconomicTransaction[] {
  const accountRows = db.getAllSync<AccountTxnRow>(
    `SELECT t.id, t.accountId, a.name AS accountName, t.type, t.transactionType,
            t.affectsAnalytics, t.amount, t.description, t.createdAt, t.categoryId,
            t.incomeType, t.investmentId
     FROM transactions t
     LEFT JOIN accounts a ON a.id = t.accountId
     ORDER BY t.createdAt DESC`
  );

  const creditRows = db.getAllSync<CreditTxnRow>(
    `SELECT id, creditCardId, description, amount, purchaseDate, categoryId
     FROM credit_transactions
     ORDER BY purchaseDate DESC`
  );

  const merged: EconomicTransaction[] = [
    ...accountRows.map(mapAccountRow),
    ...creditRows.map(mapCreditRow),
  ];

  const filtered = period
    ? merged.filter((t) => inPeriod(t.date, period))
    : merged;

  return filtered.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function getAnalyticsTransactions(
  period?: AnalyticsPeriod
): EconomicTransaction[] {
  return filterForAnalytics(getEconomicTransactions(period));
}

export function getGoalTransactions(period?: AnalyticsPeriod): EconomicTransaction[] {
  const base = period
    ? getEconomicTransactions(period)
    : getEconomicTransactions();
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

export function getEconomicTransactionCount(): number {
  return getEconomicTransactions().length;
}

export function getRecentEconomicActivity(limit: number): EconomicTransaction[] {
  return getEconomicTransactions().slice(0, limit);
}
