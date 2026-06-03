/**
 * Tipos do simulador de modalidades de compra.
 * Todos os valores monetários nesta camada são em REAIS (a UI converte centavos↔reais nas pontas).
 */

export type InvestmentReference =
  | { kind: 'cdb'; cdiPercent: 100 | 105 | 110 }
  | { kind: 'poupanca' };

export type ScenarioId =
  | 'a_vista'
  | 'parcelado_sem_juros'
  | 'parcelado_com_juros'
  | 'hibrido';

export type SimulatorMode = 'simple' | 'hybrid';

export interface PurchaseSimulationInput {
  /** Valor do produto (etiqueta), em reais. */
  productValue: number;
  installments: number;
  /** Juros mensal do parcelamento com juros, em decimal (0.02 = 2% a.m.). */
  monthlyInterest: number;
  reference: InvestmentReference;
  /** CDI anual efetivo, em decimal. */
  cdiAnnual: number;
  availableCash: number;
  /** Preço à vista oferecido pela loja (opcional). Se omitido, à vista = etiqueta. */
  offeredCashPrice?: number | null;
  /** Regra pessoal: só compra à vista se desconto ≥ este % (opcional). */
  userMinDiscountPercent?: number | null;
}

export interface HybridPaymentInput {
  listPrice: number;
  downPayment: number;
  interestFreePrincipal: number;
  interestFreeInstallments: number;
  financedPrincipal: number;
  financedInstallments: number;
  /** Taxa fixa do cartão/loja em % (ex.: 3.5). */
  cardFixedPercent: number;
  /** Incremento por parcela em % (ex.: 1.5) → n parcelas: fixa + (n-1)*incremento. */
  cardPerInstallmentPercent: number;
  /** Override: total pago no bloco com juros informado pela loja. */
  financedTotalOverride?: number | null;
  reference: InvestmentReference;
  cdiAnnual: number;
  availableCash: number;
}

export interface HybridPaymentBreakdown {
  downPayment: number;
  interestFree: { principal: number; installments: number; installmentValue: number; totalPaid: number };
  financed: {
    principal: number;
    installments: number;
    totalRatePercent: number;
    totalPaid: number;
    installmentValue: number;
  };
}

export interface ScenarioOutcome {
  id: ScenarioId;
  applicable: boolean;
  installmentValue: number;
  totalPaid: number;
  grossYield: number;
  netYield: number;
  realCost: number;
  monthlyBalances: number[];
  hybridBreakdown?: HybridPaymentBreakdown;
}

export interface CashDiscountInsight {
  benchmarkScenarioId: ScenarioId;
  listPrice: number;
  maxCashPriceToTie: number;
  minDiscountPercentToTie: number;
  cashWinsAtListPrice: boolean;
  /** Preço à vista usado no cenário (oferta da loja ou etiqueta). */
  effectiveCashPrice: number;
  /** Desconto % da etiqueta no preço à vista efetivo. */
  offeredDiscountPercent: number;
  userMinDiscountPercent: number | null;
  /** Regra pessoal é atingível: exige ≤ desconto que a matemática pede. */
  meetsUserRule: boolean | null;
  /** Com preço oferecido, à vista vence o benchmark? */
  cashBeatsBenchmarkWithOffer: boolean | null;
  summaryLines: string[];
}

export interface EntradaInsightPoint {
  downPayment: number;
  downPaymentPercent: number;
  realCost: number;
}

export interface EntradaInsight {
  optimalDownPayment: number;
  optimalDownPaymentPercent: number;
  optimalRealCost: number;
  realCostAtZero: number;
  realCostAtMax: number;
  savingsVsZero: number;
  marginalNote: string;
  curve: EntradaInsightPoint[];
}

export interface PurchaseSimulationResult {
  scenarios: ScenarioOutcome[];
  winnerId: ScenarioId;
  winnerExplanation: string;
  savingsVsWorst: number;
  investedCapital: number;
  cashDiscount: CashDiscountInsight | null;
}

export interface HybridSimulationResult {
  scenario: ScenarioOutcome;
  cashDiscount: CashDiscountInsight | null;
  entradaInsight: EntradaInsight | null;
  structureValid: boolean;
  structureError: string | null;
}
