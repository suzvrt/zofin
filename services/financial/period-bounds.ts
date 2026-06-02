import type { AnalyticsPeriod } from '@/services/financial/analytics';

/** Intervalo inclusivo em YYYY-MM-DD para `date(col) >= date(?) AND date(col) <= date(?)`. */
export function inclusivePeriodDateBounds(period: AnalyticsPeriod): [string, string] {
  return [period.start.slice(0, 10), period.end.slice(0, 10)];
}
