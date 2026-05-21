import type { Investment } from '@/types/investments';
import { estimateFixedIncomeValue, resolveAnnualRate } from '@/utils/investment-calculations';

export type ValuationInput = {
  type: Investment['type'];
  subtype: Investment['subtype'];
  initialValue: number;
  startDate: string;
  status: Investment['status'];
  rateType: Investment['rateType'];
  cdiPercent: Investment['cdiPercent'];
  fixedAnnualRate: Investment['fixedAnnualRate'];
  manualCurrentValue: Investment['manualCurrentValue'];
  quantity: Investment['quantity'];
  currentQuote: Investment['currentQuote'];
  realizedYield?: number;
};

/** Valorização ainda não realizada em conta. */
export function computeUnrealizedYield(
  investedAmount: number,
  estimatedValue: number,
  realizedYield: number
): number {
  const totalGain = Math.max(0, estimatedValue - investedAmount);
  return Math.max(0, totalGain - realizedYield);
}

export function enrichPatrimony(
  row: ValuationInput,
  cdiAnnual: number
): Pick<
  Investment,
  'currentValue' | 'investedAmount' | 'realizedYield' | 'unrealizedYield' | 'estimatedReturnPct'
> {
  const investedAmount = row.initialValue;
  const realizedYield = row.realizedYield ?? 0;

  if (row.status !== 'active') {
    return {
      investedAmount,
      currentValue: 0,
      realizedYield,
      unrealizedYield: 0,
      estimatedReturnPct: investedAmount > 0 ? (realizedYield / investedAmount) * 100 : 0,
    };
  }

  let estimatedValue: number;
  if (row.type === 'fixed_income') {
    if (row.manualCurrentValue != null && row.manualCurrentValue > 0) {
      estimatedValue = row.manualCurrentValue;
    } else {
      const annual = resolveAnnualRate(
        row.rateType,
        cdiAnnual,
        row.cdiPercent,
        row.fixedAnnualRate
      );
      estimatedValue = estimateFixedIncomeValue(
        investedAmount,
        annual,
        row.startDate
      );
    }
  } else {
    const q = row.quantity ?? 0;
    const quote = row.currentQuote ?? 0;
    estimatedValue = q * quote;
  }

  const unrealizedYield = computeUnrealizedYield(
    investedAmount,
    estimatedValue,
    realizedYield
  );

  return {
    investedAmount,
    currentValue: estimatedValue,
    realizedYield,
    unrealizedYield,
    estimatedReturnPct:
      investedAmount > 0
        ? ((estimatedValue - investedAmount) / investedAmount) * 100
        : 0,
  };
}
