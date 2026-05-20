import { getSpendingSummary } from '@/services/financial/analytics';
import type { AnalyticsPeriod } from '@/services/financial/analytics';

/** Receitas reais registradas no período (transações de income). */
export function getActualMonthlyIncome(period: AnalyticsPeriod): number {
  return getSpendingSummary(period).totalIncome;
}
