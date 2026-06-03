import { formatCurrency } from '@/utils/format';

import type {
  CashDiscountInsight,
  PurchaseSimulationInput,
  ScenarioId,
  ScenarioOutcome,
} from './types';

function findScenario(scenarios: ScenarioOutcome[], id: ScenarioId): ScenarioOutcome | undefined {
  return scenarios.find((s) => s.id === id && s.applicable);
}

function pickBenchmark(scenarios: ScenarioOutcome[]): ScenarioOutcome | undefined {
  return (
    findScenario(scenarios, 'parcelado_sem_juros') ??
    findScenario(scenarios, 'parcelado_com_juros') ??
    findScenario(scenarios, 'hibrido')
  );
}

const BENCHMARK_LABELS: Record<string, string> = {
  parcelado_sem_juros: 'parcelar sem juros',
  parcelado_com_juros: 'parcelar com juros',
  hibrido: 'o plano híbrido',
};

function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return rounded % 1 === 0 ? String(Math.round(rounded)) : rounded.toFixed(1).replace('.', ',');
}

export function buildCashDiscountInsight(
  listPrice: number,
  scenarios: ScenarioOutcome[],
  input: Pick<
    PurchaseSimulationInput,
    'offeredCashPrice' | 'userMinDiscountPercent'
  >
): CashDiscountInsight | null {
  const list = Math.max(0, listPrice);
  if (list <= 0) return null;

  const bench = pickBenchmark(scenarios);
  if (!bench) return null;

  const aVista = scenarios.find((s) => s.id === 'a_vista');
  const netYieldBench = bench.netYield;
  const maxCashPriceToTie = Math.max(0, list - netYieldBench);
  const minDiscountPercentToTie = list > 0 ? (netYieldBench / list) * 100 : 0;

  const offered =
    input.offeredCashPrice != null && input.offeredCashPrice > 0
      ? input.offeredCashPrice
      : list;
  const effectiveCashPrice = Math.min(offered, list);
  const offeredDiscountPercent =
    list > 0 ? ((list - effectiveCashPrice) / list) * 100 : 0;

  const cashRealCost = effectiveCashPrice;
  const cashWinsAtListPrice =
    Boolean(aVista?.applicable) && cashRealCost <= bench.realCost;
  const cashBeatsBenchmarkWithOffer =
    input.offeredCashPrice != null && input.offeredCashPrice > 0
      ? cashRealCost <= bench.realCost
      : null;

  const userMin = input.userMinDiscountPercent ?? null;
  let meetsUserRule: boolean | null = null;
  if (userMin != null && userMin > 0) {
    /** Regra pessoal alinhada ao piso (plano: minDiscount >= userMin). */
    meetsUserRule = minDiscountPercentToTie >= userMin;
  }

  const benchLabel = BENCHMARK_LABELS[bench.id] ?? bench.id;
  const summaryLines: string[] = [];

  if (cashWinsAtListPrice) {
    summaryLines.push('Não precisa de desconto: pagar à vista ao preço de etiqueta já é a melhor opção.');
  } else if (netYieldBench < 0.01) {
    summaryLines.push(
      'Sem capital rendendo, o desconto “financeiro” é ~0%. A decisão é preço, fluxo de caixa e regra da loja.'
    );
  } else {
    summaryLines.push(
      `Pague até ${formatCurrency(maxCashPriceToTie)} à vista para empatar com ${benchLabel}.`
    );
    summaryLines.push(
      `Equivale a ~${formatPercent(minDiscountPercentToTie)}% abaixo da etiqueta (${formatCurrency(list)}).`
    );
  }

  if (!aVista?.applicable) {
    summaryLines.push(
      'Para pagar à vista ao preço cheio, precisaria de saldo em conta suficiente (e eventual desconto).'
    );
  }

  if (userMin != null && userMin > 0) {
    if (meetsUserRule) {
      summaryLines.push(
        `Sua regra (≥ ${formatPercent(userMin)}% de desconto) cobre o piso financeiro (~${formatPercent(minDiscountPercentToTie)}%). Se a loja oferecer esse desconto, à vista pode valer.`
      );
    } else {
      summaryLines.push(
        `Sua regra: só à vista com ≥ ${formatPercent(userMin)}% — o piso financeiro pede ~${formatPercent(minDiscountPercentToTie)}%. Você exige mais desconto do que o rendimento sozinho justifica.`
      );
    }
  }

  if (cashBeatsBenchmarkWithOffer != null) {
    summaryLines.push(
      cashBeatsBenchmarkWithOffer
        ? `Com ${formatCurrency(effectiveCashPrice)} à vista (${formatPercent(offeredDiscountPercent)}% off), à vista vence ${benchLabel}.`
        : `Com ${formatCurrency(effectiveCashPrice)} à vista, parcelar ainda sai na frente.`
    );
  }

  return {
    benchmarkScenarioId: bench.id,
    listPrice: list,
    maxCashPriceToTie,
    minDiscountPercentToTie,
    cashWinsAtListPrice,
    effectiveCashPrice,
    offeredDiscountPercent,
    userMinDiscountPercent: userMin,
    meetsUserRule,
    cashBeatsBenchmarkWithOffer,
    summaryLines,
  };
}
