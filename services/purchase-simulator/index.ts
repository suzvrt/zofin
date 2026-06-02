export { simulatePurchase } from './simulate';
export { priceInstallment, priceTotalPaid } from './price';
export { regressiveTaxRate, netYield } from './tax';
export {
  annualToMonthlyRate,
  referenceMonthlyRate,
  projectBalance,
  holdingDaysFor,
  POUPANCA_MONTHLY_RATE,
  DAYS_PER_MONTH,
} from './yield';
export type {
  InvestmentReference,
  ScenarioId,
  ScenarioOutcome,
  PurchaseSimulationInput,
  PurchaseSimulationResult,
} from './types';
