import type { AnalyticsPeriod } from '@/services/financial/analytics';

export type TransactionDirectionFilter = 'all' | 'income' | 'expense';

export type TransactionListFilters = {
  direction?: TransactionDirectionFilter;
  period?: AnalyticsPeriod | null;
  accountId?: number | null;
  categoryId?: number | null | 'uncategorized';
  search?: string;
};

export const DEFAULT_TRANSACTION_LIST_FILTERS: TransactionListFilters = {
  direction: 'all',
  accountId: null,
  categoryId: null,
  search: '',
};

export function hasActiveTransactionFilters(
  filters: TransactionListFilters = DEFAULT_TRANSACTION_LIST_FILTERS
): boolean {
  const direction = filters.direction ?? 'all';
  if (direction !== 'all') return true;
  if (filters.period != null) return true;
  if (filters.accountId != null) return true;
  if (filters.categoryId != null) return true;
  if (normalizeSearchTerm(filters.search)) return true;
  return false;
}

/** Ignora busca com menos de 2 caracteres (após trim). */
export function normalizeSearchTerm(search?: string): string | null {
  const term = search?.trim() ?? '';
  if (term.length < 2) return null;
  return term;
}

export type LedgerFilterClause = {
  sql: string;
  params: (string | number)[];
};

export type LedgerFilterBuild = {
  account: LedgerFilterClause;
  credit: LedgerFilterClause;
  /** Quando false, o ramo credit_card do UNION deve ser omitido. */
  includeCreditBranch: boolean;
  creditJoin: string;
};

function periodBounds(period: AnalyticsPeriod): [string, string] {
  return [period.start.slice(0, 10), period.end.slice(0, 10)];
}

function appendAccountCategory(
  conditions: string[],
  params: (string | number)[],
  categoryId: TransactionListFilters['categoryId']
) {
  if (categoryId == null) return;
  if (categoryId === 'uncategorized') {
    conditions.push('t.categoryId IS NULL');
    return;
  }
  conditions.push('t.categoryId = ?');
  params.push(categoryId);
}

function appendCreditCategory(
  conditions: string[],
  params: (string | number)[],
  categoryId: TransactionListFilters['categoryId']
) {
  if (categoryId == null) return;
  if (categoryId === 'uncategorized') {
    conditions.push('ct.categoryId IS NULL');
    return;
  }
  conditions.push('ct.categoryId = ?');
  params.push(categoryId);
}

function appendSearch(
  conditions: string[],
  params: (string | number)[],
  column: string,
  search?: string
) {
  const term = normalizeSearchTerm(search);
  if (!term) return;
  conditions.push(`LOWER(${column}) LIKE LOWER(?)`);
  params.push(`%${term}%`);
}

/**
 * Monta WHERE/JOIN para o ledger paginado (conta + cartão realizados).
 * `todaySql` é obrigatório no ramo credit (parcelas com data ≤ hoje).
 */
export function buildLedgerFilterClauses(
  filters: TransactionListFilters = DEFAULT_TRANSACTION_LIST_FILTERS,
  options: { todaySql: string; period?: AnalyticsPeriod }
): LedgerFilterBuild {
  const direction = filters.direction ?? 'all';
  const effectivePeriod = options.period ?? filters.period ?? undefined;

  const accountConditions: string[] = [];
  const creditConditions: string[] = [`date(ct.purchaseDate) <= date(?)`];
  const accountParams: (string | number)[] = [];
  const creditParams: (string | number)[] = [options.todaySql];

  let creditJoin = '';
  let includeCreditBranch = direction !== 'income';

  if (effectivePeriod) {
    const [start, end] = periodBounds(effectivePeriod);
    accountConditions.push(
      'date(t.createdAt) >= date(?)',
      'date(t.createdAt) <= date(?)'
    );
    accountParams.push(start, end);
    creditConditions.push(
      'date(ct.purchaseDate) >= date(?)',
      'date(ct.purchaseDate) <= date(?)'
    );
    creditParams.push(start, end);
  }

  if (direction === 'income') {
    accountConditions.push("t.type = 'income'");
  } else if (direction === 'expense') {
    accountConditions.push("t.type = 'expense'");
  }

  if (filters.accountId != null) {
    accountConditions.push('t.accountId = ?');
    accountParams.push(filters.accountId);
    creditJoin =
      'INNER JOIN credit_cards cc ON cc.id = ct.creditCardId AND cc.accountId = ?';
    creditParams.push(filters.accountId);
  }

  appendAccountCategory(accountConditions, accountParams, filters.categoryId);
  appendCreditCategory(creditConditions, creditParams, filters.categoryId);
  appendSearch(accountConditions, accountParams, 't.description', filters.search);
  appendSearch(creditConditions, creditParams, 'ct.description', filters.search);

  const accountWhere =
    accountConditions.length > 0 ? `WHERE ${accountConditions.join(' AND ')}` : '';
  const creditWhere =
    creditConditions.length > 0 ? `WHERE ${creditConditions.join(' AND ')}` : '';

  return {
    account: { sql: accountWhere, params: accountParams },
    credit: { sql: creditWhere, params: creditParams },
    includeCreditBranch,
    creditJoin,
  };
}

export function countActiveSheetFilters(
  filters: TransactionListFilters = DEFAULT_TRANSACTION_LIST_FILTERS
): number {
  let n = 0;
  if (filters.accountId != null) n += 1;
  if (filters.categoryId != null) n += 1;
  if (normalizeSearchTerm(filters.search)) n += 1;
  return n;
}
