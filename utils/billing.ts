import type { InvoiceStatus } from '@/types';

/** Billing cycle helpers — single source of truth for invoice competence. */

export function parseCompetence(competence: string): { year: number; month: number } {
  const [y, m] = competence.split('-').map(Number);
  return { year: y, month: m };
}

export function formatCompetence(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Day of month capped to month's length. */
export function clampDay(year: number, month: number, day: number): number {
  const last = new Date(year, month, 0).getDate();
  return Math.min(day, last);
}

/**
 * Which invoice (YYYY-MM) a purchase belongs to.
 * Before closing day → current month's cycle; on/after → next month.
 */
export function getCompetenceForPurchase(purchaseDate: Date, closingDay: number): string {
  const day = purchaseDate.getDate();
  let year = purchaseDate.getFullYear();
  let month = purchaseDate.getMonth() + 1;

  if (day >= closingDay) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return formatCompetence(year, month);
}

/** Due date ISO for an invoice competence. */
export function getDueDateForCompetence(
  competence: string,
  closingDay: number,
  dueDay: number
): string {
  const { year, month } = parseCompetence(competence);
  let dueYear = year;
  let dueMonth = month;

  if (dueDay <= closingDay) {
    dueMonth += 1;
    if (dueMonth > 12) {
      dueMonth = 1;
      dueYear += 1;
    }
  }

  const actualDay = clampDay(dueYear, dueMonth, dueDay);
  return new Date(dueYear, dueMonth - 1, actualDay, 12, 0, 0).toISOString();
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Effective status: open invoices past due become closed. */
export function resolveInvoiceStatus(
  stored: InvoiceStatus,
  dueDate: string
): InvoiceStatus {
  if (stored === 'paid') return 'paid';
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  if (stored === 'open' && due < today) return 'closed';
  return stored;
}

export function formatCompetenceLabel(competence: string): string {
  const { year, month } = parseCompetence(competence);
  const date = new Date(year, month - 1, 1);
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function splitInstallmentAmounts(total: number, count: number): number[] {
  const base = Math.floor((total * 100) / count) / 100;
  const amounts = Array(count).fill(base);
  const sum = amounts.reduce((a, b) => a + b, 0);
  amounts[count - 1] = Math.round((total - sum + amounts[count - 1]) * 100) / 100;
  return amounts;
}
