import { getActiveGoalPeriod } from '@/services/analytics-helpers/goal-progress';
import {
  getCurrentMonthPeriod,
  type AnalyticsPeriod,
} from '@/services/financial/analytics';
import { localDateFromReference } from '@/services/financial/ledger-timing';
import type { PeriodPreset, PeriodPresetId } from '@/types/analytics';

export const PERIOD_PRESETS: PeriodPreset[] = [
  { id: 'active_cycle', label: 'Ciclo ativo' },
  { id: 'last_7_days', label: '7 dias' },
  { id: 'current_month', label: 'Mês atual' },
  { id: 'last_3_months', label: '3 meses' },
  { id: 'last_12_months', label: '12 meses' },
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Resolve preset → intervalo inclusivo (YYYY-MM-DD). */
export function resolvePeriodPreset(
  preset: PeriodPresetId,
  reference = new Date()
): AnalyticsPeriod {
  const end = new Date(reference);
  end.setHours(12, 0, 0, 0);

  switch (preset) {
    case 'active_cycle':
      return getActiveGoalPeriod(reference);
    case 'current_month':
      return getCurrentMonthPeriod(reference);
    case 'last_7_days': {
      const endStr = localDateFromReference(reference);
      const [y, m, d] = endStr.split('-').map(Number);
      const startD = new Date(y, m - 1, d);
      startD.setDate(startD.getDate() - 6);
      return { start: toIsoDate(startD), end: endStr };
    }
    case 'last_3_months': {
      const start = new Date(end.getFullYear(), end.getMonth() - 2, 1);
      return { start: toIsoDate(start), end: toIsoDate(end) };
    }
    case 'last_12_months': {
      const start = new Date(end.getFullYear(), end.getMonth() - 11, 1);
      return { start: toIsoDate(start), end: toIsoDate(end) };
    }
    default: {
      const _exhaustive: never = preset;
      return _exhaustive;
    }
  }
}

export function getPeriodLabel(preset: PeriodPresetId): string {
  return PERIOD_PRESETS.find((p) => p.id === preset)?.label ?? preset;
}

const MONTHS_SHORT = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
];

function parseIso(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Rótulo editorial do intervalo (ex.: "1–20 mai" ou "mar – mai 2025"). */
export function formatPeriodRange(period: AnalyticsPeriod): string {
  const start = parseIso(period.start);
  const end = parseIso(period.end);

  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth =
    sameYear &&
    start.getMonth() === end.getMonth();

  const fmtDay = (d: Date) => String(d.getDate());
  const fmtMonth = (d: Date) => MONTHS_SHORT[d.getMonth()];
  const fmtYear = (d: Date) => d.getFullYear();

  if (sameMonth) {
    if (start.getDate() === end.getDate()) {
      return `${fmtDay(start)} ${fmtMonth(start)} ${fmtYear(start)}`;
    }
    return `${fmtDay(start)}–${fmtDay(end)} ${fmtMonth(end)}`;
  }

  if (sameYear) {
    return `${fmtDay(start)} ${fmtMonth(start)} – ${fmtDay(end)} ${fmtMonth(end)}`;
  }

  return `${fmtDay(start)} ${fmtMonth(start)} ${fmtYear(start)} – ${fmtDay(end)} ${fmtMonth(end)} ${fmtYear(end)}`;
}

/** Período customizado futuro — mesma interface dos presets. */
export function createCustomPeriod(start: string, end: string): AnalyticsPeriod {
  return { start: start.slice(0, 10), end: end.slice(0, 10) };
}
