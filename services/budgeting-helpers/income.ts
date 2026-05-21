import type { AnalyticsPeriod } from '@/services/financial/analytics';
import { getTotalIncomeForPeriod } from '@/services/income-services';

/** Receitas reais registradas no período (entradas classificadas, exclui patrimônio técnico). */
export function getActualMonthlyIncome(period: AnalyticsPeriod): number {
  return getTotalIncomeForPeriod(period);
}
