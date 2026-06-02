import { startOfDay } from '@/services/forecasting/horizon';
import type { EconomicTransaction } from '@/types';

/** Data local YYYY-MM-DD para filtros SQL. */
export function localDateFromReference(reference = new Date()): string {
  const d = new Date(reference);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayDateSql(): string {
  return localDateFromReference();
}

/** Parcelas de cartão com data de compra após hoje ainda não impactam o extrato. */
export function isFutureEconomicTransaction(item: EconomicTransaction): boolean {
  return item.source === 'credit_card' && isFutureLedgerDate(item.date);
}

export function isFutureLedgerDate(isoDate: string): boolean {
  return startOfDay(new Date(isoDate)) > startOfDay(new Date());
}

export function filterRealizedLedger(
  items: EconomicTransaction[]
): EconomicTransaction[] {
  return items.filter((item) => !isFutureEconomicTransaction(item));
}
