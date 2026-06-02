import type { EconomicTransactionsQuery } from '@/services/financial/analytics';
import type { TransactionListFilters } from '@/services/financial/transaction-list-filters';
import { resolvePeriodPreset, getPeriodLabel } from '@/services/analytics-helpers/period';
import type { PeriodPresetId } from '@/types/analytics';
import type { TransactionDirectionFilter } from '@/services/financial/transaction-list-filters';
import { hasActiveTransactionFilters } from '@/services/financial/transaction-list-filters';

export type TransactionPeriodPresetId = PeriodPresetId | 'all';

export function hasAnyTransactionListFilters(
  direction: TransactionDirectionFilter,
  periodPreset: TransactionPeriodPresetId,
  filters: TransactionListFilters
): boolean {
  return (
    direction !== 'all' ||
    periodPreset !== 'all' ||
    hasActiveTransactionFilters(filters)
  );
}

export function countAllTransactionListFilters(
  direction: TransactionDirectionFilter,
  periodPreset: TransactionPeriodPresetId,
  filters: TransactionListFilters
): number {
  let n = 0;
  if (direction !== 'all') n += 1;
  if (periodPreset !== 'all') n += 1;
  if (filters.accountId != null) n += 1;
  if (filters.categoryId != null) n += 1;
  if (filters.search?.trim() && filters.search.trim().length >= 2) n += 1;
  return n;
}

export function buildTransactionsListQuery(
  limit: number,
  direction: TransactionDirectionFilter,
  periodPreset: TransactionPeriodPresetId,
  filters: TransactionListFilters
): EconomicTransactionsQuery {
  const listFilters: TransactionListFilters = {
    ...filters,
    direction,
  };

  return {
    limit,
    period: periodPreset === 'all' ? undefined : resolvePeriodPreset(periodPreset),
    filters: listFilters,
  };
}

type SummaryLookup = {
  accountName?: string;
  categoryName?: string;
};

export function formatTransactionFilterSummary(
  direction: TransactionDirectionFilter,
  periodPreset: TransactionPeriodPresetId,
  filters: TransactionListFilters,
  lookup: SummaryLookup = {}
): string {
  if (!hasAnyTransactionListFilters(direction, periodPreset, filters)) {
    return 'Filtrar';
  }

  const parts: string[] = [];

  if (direction === 'income') parts.push('Entradas');
  else if (direction === 'expense') parts.push('Saídas');

  if (periodPreset !== 'all') {
    parts.push(getPeriodLabel(periodPreset));
  }

  if (filters.accountId != null) {
    parts.push(lookup.accountName ?? 'Conta');
  }

  if (filters.categoryId === 'uncategorized') {
    parts.push('Sem categoria');
  } else if (filters.categoryId != null) {
    parts.push(lookup.categoryName ?? 'Categoria');
  }

  const search = filters.search?.trim();
  if (search && search.length >= 2) {
    parts.push(`"${search}"`);
  }

  return parts.length > 0 ? `Filtros: ${parts.join(' · ')}` : 'Filtrar';
}
