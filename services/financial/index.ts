export {
  filterForAnalytics,
  filterForCategories,
  filterForGoals,
  filterForIncomeAnalytics,
  isOutflowType,
} from '@/services/financial/filters';

export {
  createIncomeTransaction,
  createInvestmentYield,
  getIncomeAnalyticsTransactions,
  getIncomeByType,
  getTotalIncomeForPeriod,
  type CreateIncomeTransactionInput,
  type IncomeByTypeRow,
} from '@/services/income-services';

export {
  getAnalyticsTransactions,
  getCurrentMonthPeriod,
  getCurrentMonthSpending,
  getEconomicTransactions,
  getEconomicTransactionCount,
  getFilteredEconomicTransactionCount,
  getFutureCreditTransactionCount,
  getFutureCreditTransactions,
  getRealizedEconomicTransactions,
  type EconomicTransactionsQuery,
  type TransactionListFilters,
  DEFAULT_TRANSACTION_LIST_FILTERS,
  hasActiveTransactionFilters,
  countActiveSheetFilters,
  getGoalTransactions,
  getRecentEconomicActivity,
  getSpendingSummary,
  type AnalyticsPeriod,
  type SpendingSummary,
} from '@/services/financial/analytics';

export {
  filterRealizedLedger,
  isFutureEconomicTransaction,
  isFutureLedgerDate,
  todayDateSql,
} from '@/services/financial/ledger-timing';

export {
  getUpcomingLedgerCount,
  getUpcomingLedgerTotalCount,
  getUpcomingLedgerEntries,
  hasUpcomingLedgerEntries,
  type UpcomingLedgerEntry,
} from '@/services/financial/upcoming-ledger';

export { settleInvoicePayment } from '@/services/financial/invoice-payment';

export {
  calculateCashImpact,
  createCreditCardPaymentFromBill,
  settleBillWithAccount,
  settleBillWithCreditCard,
  settleRecurringBillInstance,
  revertCreditCardBillSettlement,
  type BillSettlementResult,
  type SettleRecurringBillInput,
} from '@/services/financial/bill-settlement';

export {
  createFinancialEntry,
  validateCreateFinancialEntry,
  type CreateFinancialEntryInput,
  type CreateFinancialEntryResult,
  type FinancialEntryMode,
} from '@/services/financial/create-entry';

export {
  getInstallmentPreview,
  type InstallmentPreview,
} from '@/services/financial/installment-preview';

export {
  deleteAccountTransaction,
  deleteCreditPurchase,
  deleteEconomicTransaction,
  getAccountTransactionDeleteMessage,
  getCreditPurchaseDeleteMessage,
  getEconomicTransactionDeleteMessage,
} from '@/services/financial/transaction-deletion';

export {
  getGoalEligibleTransactions,
  getGoalProgressList,
  getMonthlySpendingByCategory,
  getMonthlyTotalSpending,
  getExpensesByCategory,
  getExpensesByPeriod,
  getTopCategories,
  getChartCategories,
  getTotalExpensesForPeriod,
  resolvePeriodPreset,
  formatPeriodRange,
  PERIOD_PRESETS,
} from '@/services/analytics-helpers';

export {
  getSpendingDashboard,
  getBudgetProgress,
} from '@/services/analytics-services';

export type {
  BudgetPlanMode,
  DynamicBudgetSnapshot,
  GoalProgress,
  GoalProgressStatus,
  MonthlyBudgetPlan,
  SpendingPaceStatus,
} from '@/types/budgeting';

export {
  getDynamicBudgetSnapshot,
  getActiveMonthlyBudgetPlan,
  getMonthlyBudgetPlan,
  saveMonthlyBudgetPlan,
  deactivateMonthlyBudgetPlan,
} from '@/services/budgeting-services';
