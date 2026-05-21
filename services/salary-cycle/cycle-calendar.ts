import type { MonthCalendar } from '@/services/budgeting-helpers/month-dates';
import { daysUntilPayDate } from '@/services/salary-cycle/resolve-cycle';

function parseNoon(isoDate: string): Date {
  return new Date(`${isoDate.slice(0, 10)}T12:00:00`);
}

/** Calendário do ciclo salarial (compatível com orçamento dinâmico). */
export function getCycleCalendar(
  cycleStart: string,
  cycleEnd: string,
  nextPayDate: string,
  reference = new Date()
): MonthCalendar {
  const start = parseNoon(cycleStart);
  const end = parseNoon(cycleEnd);
  const ref = new Date(reference);
  ref.setHours(12, 0, 0, 0);

  const msDay = 86_400_000;
  const daysInMonth =
    Math.round((end.getTime() - start.getTime()) / msDay) + 1;
  const elapsedRaw = Math.round((ref.getTime() - start.getTime()) / msDay) + 1;
  const daysElapsed = Math.min(Math.max(1, elapsedRaw), daysInMonth);
  const daysRemaining = daysUntilPayDate(ref, parseNoon(nextPayDate));

  return {
    year: ref.getFullYear(),
    month: ref.getMonth(),
    daysInMonth,
    dayOfMonth: daysElapsed,
    daysElapsed,
    daysRemaining,
  };
}
