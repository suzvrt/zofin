/**
 * Testes do builder de filtros do extrato.
 * Executar: npx tsx services/financial/transaction-list-filters.test.ts
 */
import assert from 'node:assert/strict';

import {
  buildLedgerFilterClauses,
  countActiveSheetFilters,
  DEFAULT_TRANSACTION_LIST_FILTERS,
  hasActiveTransactionFilters,
  normalizeSearchTerm,
} from './transaction-list-filters';

function testNormalizeSearch() {
  assert.equal(normalizeSearchTerm(''), null);
  assert.equal(normalizeSearchTerm('a'), null);
  assert.equal(normalizeSearchTerm('  ab  '), 'ab');
}

function testHasActiveFilters() {
  assert.equal(hasActiveTransactionFilters(DEFAULT_TRANSACTION_LIST_FILTERS), false);
  assert.equal(
    hasActiveTransactionFilters({ ...DEFAULT_TRANSACTION_LIST_FILTERS, direction: 'income' }),
    true
  );
  assert.equal(
    hasActiveTransactionFilters({
      ...DEFAULT_TRANSACTION_LIST_FILTERS,
      accountId: 1,
    }),
    true
  );
  assert.equal(
    hasActiveTransactionFilters({
      ...DEFAULT_TRANSACTION_LIST_FILTERS,
      categoryId: 'uncategorized',
    }),
    true
  );
}

function testSheetBadgeCount() {
  assert.equal(countActiveSheetFilters(DEFAULT_TRANSACTION_LIST_FILTERS), 0);
  assert.equal(
    countActiveSheetFilters({
      ...DEFAULT_TRANSACTION_LIST_FILTERS,
      accountId: 2,
      search: 'mercado',
    }),
    2
  );
}

function testDirectionIncomeExcludesCredit() {
  const built = buildLedgerFilterClauses(
    { direction: 'income' },
    { todaySql: '2026-05-26' }
  );
  assert.equal(built.includeCreditBranch, false);
  assert.ok(built.account.sql.includes("t.type = 'income'"));
}

function testDirectionExpenseIncludesCredit() {
  const built = buildLedgerFilterClauses(
    { direction: 'expense' },
    { todaySql: '2026-05-26' }
  );
  assert.equal(built.includeCreditBranch, true);
  assert.ok(built.account.sql.includes("t.type = 'expense'"));
  assert.ok(built.credit.sql.includes('date(ct.purchaseDate) <= date(?)'));
}

function testAccountJoinsCreditCard() {
  const built = buildLedgerFilterClauses(
    { accountId: 3 },
    { todaySql: '2026-05-26' }
  );
  assert.ok(built.account.sql.includes('t.accountId = ?'));
  assert.ok(built.creditJoin.includes('cc.accountId = ?'));
  assert.deepEqual(built.account.params, [3]);
  assert.ok(built.credit.params.includes(3));
}

function testSearchClause() {
  const built = buildLedgerFilterClauses(
    { search: 'padaria' },
    { todaySql: '2026-05-26' }
  );
  assert.ok(built.account.sql.includes('LOWER(t.description) LIKE LOWER(?)'));
  assert.ok(built.credit.sql.includes('LOWER(ct.description) LIKE LOWER(?)'));
  assert.ok(built.account.params.includes('%padaria%'));
}

function testPeriodBounds() {
  const built = buildLedgerFilterClauses(
    {},
    {
      todaySql: '2026-05-26',
      period: { start: '2026-05-01', end: '2026-05-26' },
    }
  );
  assert.ok(built.account.sql.includes('date(t.createdAt) >= date(?)'));
  assert.ok(built.credit.sql.includes('date(ct.purchaseDate) >= date(?)'));
}

function run() {
  testNormalizeSearch();
  testHasActiveFilters();
  testSheetBadgeCount();
  testDirectionIncomeExcludesCredit();
  testDirectionExpenseIncludesCredit();
  testAccountJoinsCreditCard();
  testSearchClause();
  testPeriodBounds();
  console.log('transaction-list-filters: PASS');
}

run();
