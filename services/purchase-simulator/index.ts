export { simulatePurchase } from './simulate';
export {
  simulateHybridPurchase,
  validateHybridStructure,
  motoExampleHybridInput,
} from './simulate-hybrid';
export { optimizeDownPayment } from './optimize-entrada';
export { buildCashDiscountInsight } from './insights';
export { priceInstallment, priceTotalPaid } from './price';
export {
  storeCardTotalRatePercent,
  financedTotalWithStoreRate,
  linearInstallmentFromTotal,
} from './card-fee';
export { regressiveTaxRate, netYield } from './tax';
export {
  annualToMonthlyRate,
  referenceMonthlyRate,
  projectBalance,
  projectBalanceMultiLeg,
  holdingDaysFor,
  POUPANCA_MONTHLY_RATE,
  DAYS_PER_MONTH,
} from './yield';
export type {
  InvestmentReference,
  ScenarioId,
  SimulatorMode,
  ScenarioOutcome,
  PurchaseSimulationInput,
  PurchaseSimulationResult,
  CashDiscountInsight,
  HybridPaymentInput,
  HybridPaymentBreakdown,
  HybridSimulationResult,
  EntradaInsight,
  EntradaInsightPoint,
} from './types';
export type { BalanceProjection, PaymentLeg } from './yield';
