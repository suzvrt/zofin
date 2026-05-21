export {
  createIncomeTransaction,
  createInvestmentYield,
  type CreateIncomeTransactionInput,
} from '@/services/income-services/create-income';

export {
  getIncomeAnalyticsTransactions,
  getIncomeByType,
  getTotalIncomeForPeriod,
  getIncomeLinkedToInvestment,
  type IncomeByTypeRow,
} from '@/services/income-services/income-analytics';
