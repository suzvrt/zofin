import { formatCurrency } from '@/utils/format';

import { buildCashDiscountInsight } from './insights';
import { priceInstallment } from './price';
import { netYield } from './tax';
import type {
  PurchaseSimulationInput,
  PurchaseSimulationResult,
  ScenarioOutcome,
} from './types';
import { holdingDaysFor, projectBalance, referenceMonthlyRate } from './yield';

/**
 * Compara 3 modalidades de compra. Premissa central: o usuário tem `availableCash`
 * em conta hoje; o capital que participa do investimento é `min(caixa, produto)`.
 *
 * - À vista: gasta o capital agora → não rende (custo real = valor do produto).
 *   Só é aplicável quando há caixa suficiente para pagar o produto inteiro.
 * - Parcelado SEM juros: sempre parcela = produto / n (benchmark de 0%).
 * - Parcelado COM juros: parcela pela Tabela PRICE com a taxa informada.
 *
 * Nos dois parcelamentos o capital fica investido e é debitado mês a mês.
 */
export function simulatePurchase(
  input: PurchaseSimulationInput
): PurchaseSimulationResult {
  const product = Math.max(0, input.productValue);
  const months = Math.max(1, Math.floor(input.installments));
  const monthlyRate = referenceMonthlyRate(input.reference, input.cdiAnnual);
  const exempt = input.reference.kind === 'poupanca';
  const holdingDays = holdingDaysFor(months);
  const investedCapital = Math.min(Math.max(0, input.availableCash), product);
  const cashPrice =
    input.offeredCashPrice != null && input.offeredCashPrice > 0
      ? input.offeredCashPrice
      : product;
  const canPayCash = input.availableCash >= cashPrice;

  const aVista: ScenarioOutcome = {
    id: 'a_vista',
    applicable: canPayCash,
    installmentValue: cashPrice,
    totalPaid: cashPrice,
    grossYield: 0,
    netYield: 0,
    realCost: cashPrice,
    monthlyBalances: new Array(months + 1).fill(0),
  };

  const semJurosInstallment = product / months;
  const semProjection = projectBalance(
    investedCapital,
    semJurosInstallment,
    monthlyRate,
    months
  );
  const semNet = netYield(semProjection.grossYield, holdingDays, exempt);
  const semJuros: ScenarioOutcome = {
    id: 'parcelado_sem_juros',
    applicable: true,
    installmentValue: semJurosInstallment,
    totalPaid: product,
    grossYield: semProjection.grossYield,
    netYield: semNet,
    realCost: product - semNet,
    monthlyBalances: semProjection.balances,
  };

  const comJurosInstallment = priceInstallment(
    product,
    input.monthlyInterest,
    months
  );
  const comTotal = comJurosInstallment * months;
  const comProjection = projectBalance(
    investedCapital,
    comJurosInstallment,
    monthlyRate,
    months
  );
  const comNet = netYield(comProjection.grossYield, holdingDays, exempt);
  const comJuros: ScenarioOutcome = {
    id: 'parcelado_com_juros',
    applicable: true,
    installmentValue: comJurosInstallment,
    totalPaid: comTotal,
    grossYield: comProjection.grossYield,
    netYield: comNet,
    realCost: comTotal - comNet,
    monthlyBalances: comProjection.balances,
  };

  const scenarios: ScenarioOutcome[] = [aVista, semJuros, comJuros];
  const applicable = scenarios.filter((s) => s.applicable);

  // Empate é resolvido pela ordem (à vista → sem juros → com juros), via `<` estrito.
  const winner = applicable.reduce(
    (best, s) => (s.realCost < best.realCost ? s : best),
    applicable[0]
  );
  const worst = applicable.reduce(
    (w, s) => (s.realCost > w.realCost ? s : w),
    applicable[0]
  );
  const savingsVsWorst = worst.realCost - winner.realCost;

  const cashDiscount = buildCashDiscountInsight(product, scenarios, {
    offeredCashPrice: input.offeredCashPrice,
    userMinDiscountPercent: input.userMinDiscountPercent,
  });

  return {
    scenarios,
    winnerId: winner.id,
    winnerExplanation: buildExplanation(winner, savingsVsWorst, investedCapital),
    savingsVsWorst,
    investedCapital,
    cashDiscount,
  };
}

function buildExplanation(
  winner: ScenarioOutcome,
  savings: number,
  investedCapital: number
): string {
  const economia = `Economiza ${formatCurrency(savings)} frente ao pior cenário.`;

  switch (winner.id) {
    case 'parcelado_sem_juros':
      return `Parcelar sem juros e manter ${formatCurrency(investedCapital)} rendendo é a melhor escolha: o rendimento líquido de ${formatCurrency(winner.netYield)} derruba o custo real. ${economia}`;
    case 'parcelado_com_juros':
      return `Mesmo pagando juros, parcelar e deixar o capital investido sai na frente — o rendimento compensa o custo do financiamento. ${economia}`;
    case 'a_vista':
    default:
      return `Pagar à vista vence: o rendimento do dinheiro investido não cobre o custo do parcelamento. ${economia}`;
  }
}
