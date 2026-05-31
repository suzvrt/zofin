import type { WealthPeriodId, WealthPeriodPreset } from '@/types/wealth';

export const WEALTH_PERIOD_PRESETS: WealthPeriodPreset[] = [
  { id: '7d', label: '7 dias', days: 7 },
  { id: '30d', label: '30 dias', days: 30 },
  { id: '3m', label: '3 meses', days: 90 },
  { id: '6m', label: '6 meses', days: 180 },
  { id: '1y', label: '1 ano', days: 365 },
  { id: 'all', label: 'Tudo', days: null },
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function resolveWealthPeriod(
  preset: WealthPeriodId,
  reference = new Date()
): { start: string; end: string } {
  const end = new Date(reference);
  end.setHours(12, 0, 0, 0);
  const endIso = toIsoDate(end);

  const config = WEALTH_PERIOD_PRESETS.find((p) => p.id === preset);
  if (!config?.days) {
    return { start: '1970-01-01', end: endIso };
  }

  const start = new Date(end);
  start.setDate(start.getDate() - (config.days - 1));
  return { start: toIsoDate(start), end: endIso };
}

export function enumerateDays(start: string, end: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${start}T12:00:00`);
  const limit = new Date(`${end}T12:00:00`);
  while (cursor <= limit) {
    days.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function minIsoDate(a: string, b: string): string {
  return a <= b ? a : b;
}
