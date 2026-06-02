import { getAccounts, getTotalBalance, getTotalEstimatedMonthlyYield } from '@/services/accounts';
import { getCreditCards } from '@/services/creditCards';
import {
  getCurrentMonthSpending,
  getGoalProgressList,
  getFilteredEconomicTransactionCount,
  getRealizedEconomicTransactions,
  getUpcomingLedgerEntries,
  hasUpcomingLedgerEntries,
  type UpcomingLedgerEntry,
} from '@/services/financial';
import { getDashboard, getInvestments } from '@/services/investments';
import { getCdiAnnualRatePercent } from '@/services/investment-settings';
import { processDueMaturities } from '@/services/investment-services';
import { getPayablesDashboard } from '@/services/payables';
import { getRecurringBillTemplates } from '@/services/recurring-bill-templates';
import { getCycleForecast } from '@/services/financial-cycle/forecast';
import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getCycleBudgetSnapshot } from '@/services/salary-cycle';
import { setTabCache, type TabCacheKey } from '@/services/tab-data-cache';
import { getFinancialPendingSummary } from '@/services/financial-pending';
import type {
  Account,
  CreditCard,
  DynamicBudgetSnapshot,
  EconomicTransaction,
  GoalProgress,
  PayablesDashboard,
  FinancialCycleDashboard,
} from '@/types';
import type { CycleForecast } from '@/services/financial-cycle/forecast';
import type { Investment, InvestmentDashboard } from '@/types/investments';
import type { RecurringBillTemplate } from '@/types/recurring-bills';

import {
  LIST_PAGE_INITIAL,
  TRANSACTION_LIST_DEFAULT_PERIOD,
  TRANSACTION_LIST_HARD_CAP,
} from '@/constants/list-pagination';
import {
  DEFAULT_TRANSACTION_LIST_FILTERS,
  type TransactionDirectionFilter,
  type TransactionListFilters,
} from '@/services/financial/transaction-list-filters';
import { buildTransactionsListQuery } from '@/utils/transactions-list-query';
import type { PeriodPresetId } from '@/types/analytics';
import type { TransactionPeriodPresetId } from '@/utils/transactions-list-query';

export const TRANSACTIONS_PAGE_INITIAL = LIST_PAGE_INITIAL;
const UPCOMING_HORIZON_DAYS = 90;

export type AccountsTabCache = {
  accounts: Account[];
  totalBalance: number;
  monthlyYield: number;
};

export type CardsTabCache = {
  cards: CreditCard[];
  accounts: Account[];
};

export type TransactionsTabCache = {
  transactions: EconomicTransaction[];
  transactionsTotal: number;
  hasUpcoming: boolean;
  periodPreset: PeriodPresetId;
  direction: TransactionDirectionFilter;
  filters: TransactionListFilters;
};

export type TransactionsTabCacheOptions = {
  periodPreset?: PeriodPresetId;
  direction?: TransactionDirectionFilter;
  filters?: TransactionListFilters;
};

export type InvestmentsTabCache = {
  items: Investment[];
  dashboard: InvestmentDashboard;
  cdiInput: string;
};

export type BillsTabCache = {
  dashboard: PayablesDashboard;
  templates: RecurringBillTemplate[];
  accounts: Account[];
  creditCards: CreditCard[];
};

export type HomeTabCache = {
  balance: number;
  monthlyYield: number;
  invested: number;
  monthExpenses: number;
  activity: EconomicTransaction[];
  activityTotal: number;
  goalProgress: GoalProgress[];
  budgetSnapshot: DynamicBudgetSnapshot | null;
  financialCycle: FinancialCycleDashboard;
  forecast: CycleForecast;
  pendingCount: number;
  pendingMaxStaleness: 'fresh' | 'stale_30' | 'stale_60' | null;
};

export function loadAccountsTabCache(): AccountsTabCache {
  return {
    accounts: getAccounts(),
    totalBalance: getTotalBalance(),
    monthlyYield: getTotalEstimatedMonthlyYield(),
  };
}

export function loadCardsTabCache(): CardsTabCache {
  return {
    cards: getCreditCards(),
    accounts: getAccounts(),
  };
}

export function loadTransactionsTabCache(
  options: TransactionsTabCacheOptions = {}
): TransactionsTabCache {
  const periodPreset = options.periodPreset ?? TRANSACTION_LIST_DEFAULT_PERIOD;
  const direction = options.direction ?? 'all';
  const filters = options.filters ?? DEFAULT_TRANSACTION_LIST_FILTERS;
  const query = buildTransactionsListQuery(
    TRANSACTION_LIST_HARD_CAP,
    direction,
    periodPreset as TransactionPeriodPresetId,
    filters
  );

  return {
    transactions: getRealizedEconomicTransactions(query),
    transactionsTotal: getFilteredEconomicTransactionCount(query),
    hasUpcoming: hasUpcomingLedgerEntries(),
    periodPreset,
    direction,
    filters,
  };
}

export function loadUpcomingLedgerPreview(
  limit = LIST_PAGE_INITIAL
): UpcomingLedgerEntry[] {
  return getUpcomingLedgerEntries({
    limit,
    horizonDays: UPCOMING_HORIZON_DAYS,
  });
}

export function loadInvestmentsTabCache(): InvestmentsTabCache {
  processDueMaturities();
  return {
    items: getInvestments(),
    dashboard: getDashboard(),
    cdiInput: String(getCdiAnnualRatePercent().toFixed(2)),
  };
}

export function loadBillsTabCache(): BillsTabCache {
  return {
    dashboard: getPayablesDashboard(),
    templates: getRecurringBillTemplates(),
    accounts: getAccounts(),
    creditCards: getCreditCards(true),
  };
}

export function loadHomeTabCache(): HomeTabCache {
  const pending = getFinancialPendingSummary();
  return {
    balance: getTotalBalance(),
    monthlyYield: getTotalEstimatedMonthlyYield(),
    invested: getDashboard().totalInvested,
    monthExpenses: 0,
    activity: [],
    activityTotal: 0,
    goalProgress: getGoalProgressList(),
    budgetSnapshot: getCycleBudgetSnapshot(),
    financialCycle: getFinancialCycleDashboard(),
    forecast: getCycleForecast(),
    pendingCount: pending.count,
    pendingMaxStaleness: pending.maxStaleness,
  };
}

export function loadWalletTabCache(): {
  accounts: AccountsTabCache;
  cards: CardsTabCache;
} {
  return {
    accounts: loadAccountsTabCache(),
    cards: loadCardsTabCache(),
  };
}

const PREFETCH_LOADERS: Record<Exclude<TabCacheKey, 'index'>, () => unknown> = {
  wallet: loadWalletTabCache,
  bills: loadBillsTabCache,
  more: () => ({}),
  investments: loadInvestmentsTabCache,
  transactions: loadTransactionsTabCache,
};

/** Warm SQLite reads for inactive tabs (call after home is ready). */
export function prefetchSecondaryTabs(exclude: TabCacheKey = 'index'): void {
  (Object.keys(PREFETCH_LOADERS) as Exclude<TabCacheKey, 'index'>[]).forEach((key) => {
    if (key === exclude) return;
    setTabCache(key, PREFETCH_LOADERS[key]());
  });
}
