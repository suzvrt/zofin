/** Utilitários de calendário para orçamento mensal. */

export type MonthCalendar = {
  year: number;
  month: number;
  daysInMonth: number;
  dayOfMonth: number;
  daysElapsed: number;
  daysRemaining: number;
};

export function getMonthCalendar(reference = new Date()): MonthCalendar {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dayOfMonth = reference.getDate();
  const daysElapsed = dayOfMonth;
  const daysRemaining = Math.max(1, daysInMonth - dayOfMonth + 1);

  return {
    year,
    month,
    daysInMonth,
    dayOfMonth,
    daysElapsed,
    daysRemaining,
  };
}

export function isToday(isoDate: string, reference = new Date()): boolean {
  return isoDate.slice(0, 10) === reference.toISOString().slice(0, 10);
}
