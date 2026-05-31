import type { FinancialCycleBounds } from '@/types/financial-cycle';
import { daysUntilDate } from '@/services/financial-cycle/resolve-calendar-cycle';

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

function parseNoon(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/**
 * Ciclo personalizado com início e fim definidos pelo usuário.
 * Próximo marco = dia seguinte ao fim do ciclo.
 */
export function resolveCustomCycle(
  customStart: string,
  customEnd: string,
  reference = new Date()
): FinancialCycleBounds | null {
  const start = parseNoon(customStart);
  const end = parseNoon(customEnd);
  if (end.getTime() < start.getTime()) return null;

  const ref = startOfDay(reference);
  const nextCycleDate = new Date(end);
  nextCycleDate.setDate(nextCycleDate.getDate() + 1);

  let activeStart = start;
  let activeEnd = end;
  if (ref.getTime() > end.getTime()) {
    return null;
  }
  if (ref.getTime() < start.getTime()) {
    activeStart = start;
    activeEnd = end;
  }

  return {
    cycleStart: toIsoDate(activeStart),
    cycleEnd: toIsoDate(activeEnd),
    nextCycleDate: toIsoDate(nextCycleDate),
    daysRemaining: daysUntilDate(ref, nextCycleDate),
    cycleType: 'custom',
  };
}
