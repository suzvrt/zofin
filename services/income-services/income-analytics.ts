import type { IncomeType } from '@/constants/income-type';
import db from '@/database';
import {
  getAnalyticsTransactions,
  type AnalyticsPeriod,
} from '@/services/financial/analytics';
import { filterForIncomeAnalytics } from '@/services/financial/filters';
import type { EconomicTransaction } from '@/types';

export type IncomeByTypeRow = {
  incomeType: IncomeType;
  total: number;
  count: number;
};

/** Entradas que contam como receita (exclui movimentações de patrimônio técnicas). */
export function getIncomeAnalyticsTransactions(
  period?: AnalyticsPeriod
): EconomicTransaction[] {
  return filterForIncomeAnalytics(getAnalyticsTransactions(period));
}

/** Soma receitas por tipo no período. */
export function getIncomeByType(period?: AnalyticsPeriod): IncomeByTypeRow[] {
  const items = getIncomeAnalyticsTransactions(period);
  const map = new Map<IncomeType, { total: number; count: number }>();

  for (const item of items) {
    if (item.transactionType !== 'income') continue;
    const key = item.incomeType ?? 'other';
    const prev = map.get(key) ?? { total: 0, count: 0 };
    map.set(key, {
      total: prev.total + item.amount,
      count: prev.count + 1,
    });
  }

  return [...map.entries()]
    .map(([incomeType, { total, count }]) => ({ incomeType, total, count }))
    .sort((a, b) => b.total - a.total);
}

export function getTotalIncomeForPeriod(period?: AnalyticsPeriod): number {
  return getIncomeAnalyticsTransactions(period).reduce(
    (sum, item) =>
      item.transactionType === 'income' ? sum + item.amount : sum,
    0
  );
}

/** Entradas vinculadas a um investimento (qualquer incomeType). */
export function getIncomeLinkedToInvestment(investmentId: number): number[] {
  const rows = db.getAllSync<{ id: number }>(
    `SELECT id FROM transactions
     WHERE investmentId = ? AND transactionType = 'income'
     ORDER BY createdAt DESC`,
    [investmentId]
  );
  return rows.map((r) => r.id);
}
