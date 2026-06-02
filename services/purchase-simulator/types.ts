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
  | 'parcelado_com_juros';

export interface PurchaseSimulationInput {
  /** Valor do produto, em reais. */
  productValue: number;
  /** Número de parcelas (>= 1). */
  installments: number;
  /** Juros mensal do parcelamento com juros, em decimal (0.02 = 2% a.m.). 0 = sem juros. */
  monthlyInterest: number;
  /** Investimento de referência usado para render o capital remanescente. */
  reference: InvestmentReference;
  /** CDI anual efetivo, em decimal (0.1365 = 13,65% a.a.). */
  cdiAnnual: number;
  /** Dinheiro disponível em conta, em reais. Define se "à vista" é viável e quanto rende. */
  availableCash: number;
}

export interface ScenarioOutcome {
  id: ScenarioId;
  /** Cenário viável dado o caixa disponível (à vista exige caixa >= valor do produto). */
  applicable: boolean;
  /** Valor da parcela mensal (à vista = valor total pago de uma vez). */
  installmentValue: number;
  /** Soma de tudo que sai do bolso. */
  totalPaid: number;
  /** Rendimento bruto acumulado do capital investido. */
  grossYield: number;
  /** Rendimento após IR (poupança é isenta). */
  netYield: number;
  /** Métrica central: Total Pago − Rendimento Líquido. Menor = melhor. */
  realCost: number;
  /** Saldo investido ao fim de cada mês (índice 0 = hoje, antes da 1ª parcela). */
  monthlyBalances: number[];
}

export interface PurchaseSimulationResult {
  scenarios: ScenarioOutcome[];
  winnerId: ScenarioId;
  /** Frase pronta para a UI explicando por que o vencedor ganhou. */
  winnerExplanation: string;
  /** Diferença de custo real entre o pior e o melhor cenário aplicável. */
  savingsVsWorst: number;
  /** Capital que efetivamente participa do investimento: min(caixa, produto). */
  investedCapital: number;
}
