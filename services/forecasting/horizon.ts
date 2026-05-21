/** Limites do horizonte de projeção (conservador). */

export const DEFAULT_PROJECTION_HORIZON_DAYS = 90;
export const MAX_PROJECTION_HORIZON_DAYS = 180;

export function clampHorizonDays(days?: number): number {
  const requested = days ?? DEFAULT_PROJECTION_HORIZON_DAYS;
  return Math.min(Math.max(1, requested), MAX_PROJECTION_HORIZON_DAYS);
}

export function startOfDay(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function getHorizonEndDate(fromDate = new Date(), horizonDays?: number): Date {
  return addDays(startOfDay(fromDate), clampHorizonDays(horizonDays));
}

export function isWithinHorizon(isoDate: string, horizonEnd: Date): boolean {
  const d = startOfDay(new Date(isoDate));
  const end = startOfDay(horizonEnd);
  const today = startOfDay(new Date());
  return d >= today && d <= end;
}

export function isOnOrAfterToday(isoDate: string): boolean {
  return startOfDay(new Date(isoDate)) >= startOfDay(new Date());
}
