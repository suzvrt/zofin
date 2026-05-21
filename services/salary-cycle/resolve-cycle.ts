import { clampDay } from '@/utils/billing';
import type { SalaryCycleBounds } from '@/types/salary-cycle';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function payDate(year: number, monthIndex: number, payDay: number): Date {
  const day = clampDay(year, monthIndex + 1, payDay);
  return new Date(year, monthIndex, day, 12, 0, 0, 0);
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
}

/** Dias até o próximo recebimento (mínimo 1). */
export function daysUntilPayDate(reference: Date, nextPayDate: Date): number {
  const from = startOfDay(reference);
  const to = startOfDay(nextPayDate);
  const diff = Math.round((to.getTime() - from.getTime()) / 86_400_000);
  return Math.max(1, diff);
}

/**
 * Ciclo salarial: do dia de recebimento até o dia anterior ao próximo.
 * Ex.: recebe dia 5 → ciclo 05/05 a 04/06, próximo salário em 05/06.
 */
export function resolveSalaryCycle(
  payDay: number,
  reference = new Date()
): SalaryCycleBounds {
  const ref = startOfDay(reference);
  const y = ref.getFullYear();
  const m = ref.getMonth();

  const thisMonthPay = payDate(y, m, payDay);

  let cycleStart: Date;
  let nextPay: Date;

  if (ref.getTime() >= thisMonthPay.getTime()) {
    cycleStart = thisMonthPay;
    nextPay = payDate(y, m + 1, payDay);
  } else {
    cycleStart = payDate(y, m - 1, payDay);
    nextPay = thisMonthPay;
  }

  const cycleEnd = new Date(nextPay);
  cycleEnd.setDate(cycleEnd.getDate() - 1);

  return {
    cycleStart: toIsoDate(cycleStart),
    cycleEnd: toIsoDate(cycleEnd),
    nextPayDate: toIsoDate(nextPay),
    daysRemaining: daysUntilPayDate(ref, nextPay),
    payDay,
  };
}
