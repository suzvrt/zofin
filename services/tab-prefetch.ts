import { getAccounts, getTotalBalance, getTotalEstimatedMonthlyYield } from '@/services/accounts';
import { getCreditCards } from '@/services/creditCards';
import {
  getCurrentMonthSpending,
  getEconomicTransactionCount,
  getEconomicTransactions,
  getGoalProgressList,
  getRecentEconomicActivity,
} from '@/services/financial';
import { getDashboard, getInvestments } from '@/services/investments';
import { getCdiAnnualRatePercent } from '@/services/investment-settings';
import { processDueMaturities } from '@/services/investment-services';
import { getPayablesDashboard } from '@/services/payables';
import { getRecurringBillTemplates } from '@/services/recurring-bill-templates';
import { getCycleBudgetSnapshot, getSalaryCycleDashboard } from '@/services/salary-cycle';
import { setTabCache, type TabCacheKey } from '@/services/tab-data-cache';
import type {
  Account,
  CreditCard,
  DynamicBudgetSnapshot,
  EconomicTransaction,
  GoalProgress,
  PayablesDashboard,
  SalaryCycleDashboard,
} from '@/types';
import type { Investment, InvestmentDashboard } from '@/types/investments';
import type { RecurringBillTemplate } from '@/types/recurring-bills';

const TRANSACTIONS_LIST_LIMIT = 80;
const HOME_ACTIVITY_INITIAL = 5;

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
  salaryCycle: SalaryCycleDashboard;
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

export function loadTransactionsTabCache(): TransactionsTabCache {
  return {
    transactions: getEconomicTransactions().slice(0, TRANSACTIONS_LIST_LIMIT),
  };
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
  const spending = getCurrentMonthSpending();
  return {
    balance: getTotalBalance(),
    monthlyYield: getTotalEstimatedMonthlyYield(),
    invested: getDashboard().totalInvested,
    monthExpenses: spending.totalExpenses,
    activity: getRecentEconomicActivity(HOME_ACTIVITY_INITIAL),
    activityTotal: getEconomicTransactionCount(),
    goalProgress: getGoalProgressList(),
    budgetSnapshot: getCycleBudgetSnapshot(),
    salaryCycle: getSalaryCycleDashboard(),
  };
}

const PREFETCH_LOADERS: Record<Exclude<TabCacheKey, 'index'>, () => unknown> = {
  accounts: loadAccountsTabCache,
  bills: loadBillsTabCache,
  cards: loadCardsTabCache,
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
