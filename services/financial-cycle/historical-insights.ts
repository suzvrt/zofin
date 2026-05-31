import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getGoalEligibleTransactions } from '@/services/analytics-helpers';
import type { AnalyticsPeriod } from '@/services/financial/analytics';

export type CycleHistoricalInsight = {
  configured: boolean;
  /** Média de gasto por dia nos últimos 3 ciclos completos (dias com movimento). */
  medianDailySpend: number;
  /** Dia da semana com maior gasto médio (0=dom … 6=sáb). */
  peakWeekday: number | null;
  peakWeekdayLabel: string | null;
  message: string;
};

const WEEKDAY_LABELS = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
];

function shiftMonths(iso: string, delta: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const date = new Date(y, m - 1 + delta, d, 12, 0, 0, 0);
  return date.toISOString().slice(0, 10);
}

function priorCyclePeriods(
  current: AnalyticsPeriod,
  count: number
): AnalyticsPeriod[] {
  const periods: AnalyticsPeriod[] = [];
  let start = current.start;
  let end = current.end;
  for (let i = 0; i < count; i++) {
    const prevStart = shiftMonths(start, -1);
    const prevEnd = shiftMonths(end, -1);
    periods.push({ start: prevStart, end: prevEnd });
    start = prevStart;
    end = prevEnd;
  }
  return periods;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function getCycleHistoricalInsights(
  reference = new Date()
): CycleHistoricalInsight {
  const dash = getFinancialCycleDashboard(reference);
  if (!dash.configured || !dash.cycle) {
    return {
      configured: false,
      medianDailySpend: 0,
      peakWeekday: null,
      peakWeekdayLabel: null,
      message: 'Configure seu ciclo para ver padrões de gasto.',
    };
  }

  const current = { start: dash.cycle.cycleStart, end: dash.cycle.cycleEnd };
  const prior = priorCyclePeriods(current, 3);

  const dailyTotals: number[] = [];
  const weekdayTotals = new Array(7).fill(0);
  const weekdayCounts = new Array(7).fill(0);

  for (const period of prior) {
    const txns = getGoalEligibleTransactions(period);
    const byDay = new Map<string, number>();
    for (const t of txns) {
      const day = t.date.slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + t.amount);
      const wd = new Date(day + 'T12:00:00').getDay();
      weekdayTotals[wd] += t.amount;
      weekdayCounts[wd] += 1;
    }
    for (const total of byDay.values()) {
      dailyTotals.push(total);
    }
  }

  const medianDailySpend = median(dailyTotals);

  let peakWeekday: number | null = null;
  let peakAvg = 0;
  for (let wd = 0; wd < 7; wd++) {
    if (weekdayCounts[wd] === 0) continue;
    const avg = weekdayTotals[wd] / weekdayCounts[wd];
    if (avg > peakAvg) {
      peakAvg = avg;
      peakWeekday = wd;
    }
  }

  const peakWeekdayLabel =
    peakWeekday != null ? WEEKDAY_LABELS[peakWeekday] : null;

  let message = 'Sem histórico suficiente nos ciclos anteriores.';
  if (medianDailySpend > 0) {
    message = `Nos últimos ciclos, você gastou em média ${medianDailySpend.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}/dia.`;
    if (peakWeekdayLabel) {
      message += ` Gastos costumam ser maiores às ${peakWeekdayLabel}s.`;
    }
  }

  return {
    configured: true,
    medianDailySpend,
    peakWeekday,
    peakWeekdayLabel,
    message,
  };
}
