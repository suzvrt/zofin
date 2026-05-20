import type { AnalyticsPeriod } from '@/services/financial/analytics';
import { getMonthlySpendingByCategory, getMonthlyTotalSpending } from '@/services/analytics-helpers/monthly-spending';
import { getCategoryMap } from '@/services/category-services';
import type { CategoryExpense } from '@/types/analytics';

/** Fatias visíveis no gráfico (restante → Outros). */
export const MAX_CHART_CATEGORIES = 5;

/** Itens na lista de top categorias. */
export const MAX_TOP_CATEGORIES = 5;

const OTHERS_LABEL = 'Outros';

/** Paleta discreta alinhada ao dark mode. */
export const CATEGORY_CHART_COLORS = [
  '#8B93FF',
  '#6E8F9C',
  '#7FA58D',
  '#9A8BB5',
  '#A68B6B',
  '#5F6672',
] as const;

type RawCategoryRow = {
  categoryId: number | null;
  name: string;
  amount: number;
};

function findOthersCategoryId(categoryMap: Map<number, { name: string }>): number | null {
  for (const [id, cat] of categoryMap) {
    if (cat.name.toLowerCase() === 'outros') return id;
  }
  return null;
}

function buildRawRows(
  totals: Map<number | null, number>,
  categoryMap: Map<number, { name: string }>
): RawCategoryRow[] {
  const othersId = findOthersCategoryId(categoryMap);
  const rows: RawCategoryRow[] = [];

  for (const [categoryId, amount] of totals) {
    if (amount <= 0) continue;

    let name: string;
    if (categoryId == null) {
      name = OTHERS_LABEL;
    } else {
      const cat = categoryMap.get(categoryId);
      name = cat?.name ?? OTHERS_LABEL;
    }

    rows.push({ categoryId, name, amount });
  }

  rows.sort((a, b) => b.amount - a.amount);

  return mergeDuplicateOthers(rows, othersId);
}

/** Agrupa null e categoria sistema "Outros" sob o mesmo rótulo. */
function mergeDuplicateOthers(
  rows: RawCategoryRow[],
  othersId: number | null
): RawCategoryRow[] {
  const merged = new Map<string, RawCategoryRow>();

  for (const row of rows) {
    const isOthers =
      row.categoryId == null ||
      (othersId != null && row.categoryId === othersId);
    const key = isOthers ? '__others__' : String(row.categoryId);

    const existing = merged.get(key);
    if (existing) {
      existing.amount += row.amount;
    } else {
      merged.set(key, {
        categoryId: isOthers ? othersId : row.categoryId,
        name: isOthers ? OTHERS_LABEL : row.name,
        amount: row.amount,
      });
    }
  }

  return [...merged.values()].sort((a, b) => b.amount - a.amount);
}

function withPercents(
  rows: RawCategoryRow[],
  total: number
): CategoryExpense[] {
  return rows.map((row, index) => ({
    categoryId: row.categoryId,
    name: row.name,
    amount: row.amount,
    percent: total > 0 ? row.amount / total : 0,
    color: CATEGORY_CHART_COLORS[index % CATEGORY_CHART_COLORS.length],
  }));
}

/** Agrupa categorias menores em "Outros" após os N maiores. */
export function groupWithOthers(
  items: CategoryExpense[],
  maxVisible: number
): CategoryExpense[] {
  if (items.length <= maxVisible) return items;

  const top = items.slice(0, maxVisible - 1);
  const rest = items.slice(maxVisible - 1);
  const othersAmount = rest.reduce((s, c) => s + c.amount, 0);
  const total = items.reduce((s, c) => s + c.amount, 0);

  const othersSlice: CategoryExpense = {
    categoryId: null,
    name: OTHERS_LABEL,
    amount: othersAmount,
    percent: total > 0 ? othersAmount / total : 0,
    color: CATEGORY_CHART_COLORS[CATEGORY_CHART_COLORS.length - 1],
  };

  return [...top, othersSlice];
}

/** Gastos por categoria no período (sem agrupamento visual). */
export function getExpensesByCategory(period: AnalyticsPeriod): CategoryExpense[] {
  const totals = getMonthlySpendingByCategory(period);
  const categoryMap = getCategoryMap();
  const total = getMonthlyTotalSpending(period);
  const raw = buildRawRows(totals, categoryMap);
  return withPercents(raw, total);
}

/** Top categorias para lista (limitada, sem reagrupar em Outros além do merge natural). */
export function getTopCategories(
  period: AnalyticsPeriod,
  limit = MAX_TOP_CATEGORIES
): CategoryExpense[] {
  return getExpensesByCategory(period).slice(0, limit);
}

/** Dados do gráfico de pizza — top N + Outros. */
export function getChartCategories(period: AnalyticsPeriod): CategoryExpense[] {
  const all = getExpensesByCategory(period);
  return groupWithOthers(all, MAX_CHART_CATEGORIES);
}
