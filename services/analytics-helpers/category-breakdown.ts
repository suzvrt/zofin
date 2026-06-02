import type { AnalyticsPeriod } from '@/services/financial/analytics';
import {
  getOthersCategoryId,
  isOthersCategory,
  OTHERS_LABEL,
} from '@/services/analytics-helpers/category-others';
import { getThemeTokens } from '@/constants/theme';
import { getMonthlySpendingByCategory, getMonthlyTotalSpending } from '@/services/analytics-helpers/monthly-spending';
import { getCategoryMap } from '@/services/category-services';
import type { CategoryExpense } from '@/types/analytics';

export { OTHERS_LABEL, getOthersCategoryId, isOthersCategory, resolveAnalyticsCategoryId } from '@/services/analytics-helpers/category-others';

/** Fatias visíveis no gráfico (restante → Outros). */
export const MAX_CHART_CATEGORIES = 5;

/** Itens na lista de top categorias. */
export const MAX_TOP_CATEGORIES = 5;

/** Paleta discreta alinhada ao dark mode. */
const { charts } = getThemeTokens();
export const CATEGORY_CHART_COLORS = [
  ...charts.category,
] as const;

type RawCategoryRow = {
  categoryId: number | null;
  name: string;
  amount: number;
};

function buildRawRows(
  totals: Map<number | null, number>,
  categoryMap: Map<number, { name: string }>
): RawCategoryRow[] {
  const othersId = getOthersCategoryId();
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

/** Monta linhas de categoria a partir de totais já agregados. */
export function buildCategoryExpensesFromTotals(
  totals: Map<number | null, number>,
  total: number
): CategoryExpense[] {
  const categoryMap = getCategoryMap();
  const raw = buildRawRows(totals, categoryMap);
  return withPercents(raw, total);
}

/**
 * Limita fatias do gráfico e agrupa o excedente em um único "Outros".
 * Nunca cria um segundo "Outros" se já existir (sem categoria + sistema + pequenas).
 */
export function groupWithOthers(
  items: CategoryExpense[],
  maxVisible: number
): CategoryExpense[] {
  if (items.length <= maxVisible) return items;

  const total = items.reduce((s, c) => s + c.amount, 0);
  const othersItems = items.filter(isOthersCategory);
  const regularItems = items.filter((c) => !isOthersCategory(c));

  const topRegular = regularItems.slice(0, maxVisible - 1);
  const overflowRegular = regularItems.slice(maxVisible - 1);

  const othersAmount =
    othersItems.reduce((s, c) => s + c.amount, 0) +
    overflowRegular.reduce((s, c) => s + c.amount, 0);

  const canonicalOthersId =
    othersItems.find((c) => c.categoryId != null)?.categoryId ??
    getOthersCategoryId();

  const result: CategoryExpense[] = [...topRegular];

  if (othersAmount > 0) {
    result.push({
      categoryId: canonicalOthersId,
      name: OTHERS_LABEL,
      amount: othersAmount,
      percent: total > 0 ? othersAmount / total : 0,
      color: CATEGORY_CHART_COLORS[CATEGORY_CHART_COLORS.length - 1],
    });
  }

  return result;
}

/** Gastos por categoria no período (sem agrupamento visual). */
export function getExpensesByCategory(period: AnalyticsPeriod): CategoryExpense[] {
  const totals = getMonthlySpendingByCategory(period);
  const total = getMonthlyTotalSpending(period);
  return buildCategoryExpensesFromTotals(totals, total);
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
