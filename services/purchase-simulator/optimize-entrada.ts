import { simulateHybridPurchase } from './simulate-hybrid';
import type { EntradaInsight, EntradaInsightPoint, HybridPaymentInput } from './types';

const SAMPLE_POINTS = 24;

/**
 * Otimiza entrada mantendo proporção sem juros : com juros no valor pós-entrada (C3).
 */
export function optimizeDownPayment(base: HybridPaymentInput): EntradaInsight | null {
  const postEntryTotal = base.interestFreePrincipal + base.financedPrincipal;
  if (base.listPrice <= 0 || postEntryTotal <= 0) return null;

  const freeRatio = base.interestFreePrincipal / postEntryTotal;
  const finRatio = base.financedPrincipal / postEntryTotal;

  const maxDown = Math.min(
    Math.max(0, base.availableCash),
    Math.max(0, base.listPrice - 1)
  );

  const sample = (down: number): number => {
    const remaining = base.listPrice - down;
    const input: HybridPaymentInput = {
      ...base,
      downPayment: down,
      interestFreePrincipal: remaining * freeRatio,
      financedPrincipal: remaining * finRatio,
    };
    const result = simulateHybridPurchase(input);
    if (!result.structureValid) return Infinity;
    return result.scenario.realCost;
  };

  const realCostAtZero = sample(0);
  const realCostAtMax = sample(maxDown);

  let optimalDown = 0;
  let optimalRealCost = realCostAtZero;

  const curve: EntradaInsightPoint[] = [];
  const steps = Math.min(SAMPLE_POINTS, Math.max(4, Math.floor(maxDown / 500) || 4));

  for (let i = 0; i <= steps; i++) {
    const down = steps === 0 ? 0 : (maxDown * i) / steps;
    const cost = sample(down);
    curve.push({
      downPayment: down,
      downPaymentPercent: base.listPrice > 0 ? (down / base.listPrice) * 100 : 0,
      realCost: cost,
    });
    if (cost < optimalRealCost) {
      optimalRealCost = cost;
      optimalDown = down;
    }
  }

  const savingsVsZero = realCostAtZero - optimalRealCost;
  let marginalNote: string;
  if (optimalDown < 1) {
    marginalNote =
      'Menor custo real sem entrada: vale manter o caixa investido e parcelar o máximo permitido.';
  } else if (optimalDown >= maxDown - 1) {
    marginalNote =
      'Use o caixa disponível como entrada para reduzir o principal sujeito à taxa do cartão.';
  } else {
    marginalNote =
      'Há um ponto intermediário em que o ganho de juros evitados equilibra o rendimento perdido.';
  }

  return {
    optimalDownPayment: optimalDown,
    optimalDownPaymentPercent:
      base.listPrice > 0 ? (optimalDown / base.listPrice) * 100 : 0,
    optimalRealCost,
    realCostAtZero,
    realCostAtMax,
    savingsVsZero,
    marginalNote,
    curve,
  };
}
