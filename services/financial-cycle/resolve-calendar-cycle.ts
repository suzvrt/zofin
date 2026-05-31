import type { FinancialCycleBounds } from '@/types/financial-cycle';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
}

/** Dias até a data alvo (mínimo 1). */
export function daysUntilDate(reference: Date, target: Date): number {
  const from = startOfDay(reference);
  const to = startOfDay(target);
  const diff = Math.round((to.getTime() - from.getTime()) / 86_400_000);
  return Math.max(1, diff);
}

/**
 * Ciclo = mês civil (dia 1 ao último dia).
 * Próximo marco = primeiro dia do mês seguinte.
 */
export function resolveCalendarCycle(reference = new Date()): FinancialCycleBounds {
  const ref = startOfDay(reference);
  const y = ref.getFullYear();
  const m = ref.getMonth();

  const cycleStart = new Date(y, m, 1, 12, 0, 0, 0);
  const cycleEnd = new Date(y, m + 1, 0, 12, 0, 0, 0);
  const nextCycleDate = new Date(y, m + 1, 1, 12, 0, 0, 0);

  return {
    cycleStart: toIsoDate(cycleStart),
    cycleEnd: toIsoDate(cycleEnd),
    nextCycleDate: toIsoDate(nextCycleDate),
    daysRemaining: daysUntilDate(ref, nextCycleDate),
    cycleType: 'calendar',
  };
}
