import type { InvoiceStatus } from '@/types';

/** Billing cycle helpers — single source of truth for invoice competence. */

export function parseCompetence(competence: string): { year: number; month: number } {
  const [y, m] = competence.split('-').map(Number);
  return { year: y, month: m };
}

export function formatCompetence(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Desloca competência (YYYY-MM) em N meses. */
export function addMonthsToCompetence(competence: string, months: number): string {
  const { year, month } = parseCompetence(competence);
  const d = new Date(year, month - 1 + months, 1);
  return formatCompetence(d.getFullYear(), d.getMonth() + 1);
}

/** ISO de referência (meio-dia local) para analytics da parcela na competência. */
export function competenceToPurchaseDate(competence: string): string {
  const { year, month } = parseCompetence(competence);
  return new Date(year, month - 1, 1, 12, 0, 0).toISOString();
}

/** Day of month capped to month's length. */
export function clampDay(year: number, month: number, day: number): number {
  const last = new Date(year, month, 0).getDate();
  return Math.min(day, last);
}

/**
 * Which invoice (YYYY-MM) a purchase belongs to.
 * Competência (YYYY-MM) representa o mês da fatura (nome exibido na app).
 *
 * Para um cartão com dia de fechamento `closingDay`, a competência é:
 * - compra no dia `<= closingDay` → fatura do mês seguinte
 * - compra no dia `> closingDay`  → fatura do mês seguinte ao mês seguinte
 *
 * Ex.: fechamento 25; compra 22/05 → competência 06/2026.
 */
export function getCompetenceForPurchase(purchaseDate: Date, closingDay: number): string {
  const day = purchaseDate.getDate();
  const year = purchaseDate.getFullYear();
  const month = purchaseDate.getMonth() + 1;

  const offsetMonths = day <= closingDay ? 1 : 2; // competência = mês seguinte ao fechamento
  const d = new Date(year, month - 1 + offsetMonths, 1, 12, 0, 0);
  return formatCompetence(d.getFullYear(), d.getMonth() + 1);
}

/**
 * Vencimento da fatura importada: mesmo mês/ano da competência informada,
 * no dia de vencimento configurado no cartão (sem deslocar +1 mês).
 */
export function getStatementDueDateForCompetence(
  competence: string,
  dueDay: number
): string {
  const { year, month } = parseCompetence(competence);
  const actualDay = clampDay(year, month, dueDay);
  return new Date(year, month - 1, actualDay, 12, 0, 0).toISOString();
}

/** Competência (YYYY-MM) da fatura cujo vencimento cai em `dueDate` no `dueDay` do cartão. */
export function getCompetenceForStatementDueDate(
  dueDate: Date,
  dueDay: number
): string {
  const year = dueDate.getFullYear();
  const month = dueDate.getMonth() + 1;
  const actualDueDay = dueDate.getDate();

  if (actualDueDay === clampDay(year, month, dueDay)) {
    return formatCompetence(year, month);
  }

  return formatCompetence(year, month);
}

/** Due date ISO for an invoice competence (ciclo de compras manuais). */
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
