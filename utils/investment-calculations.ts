import type { Investment, RateType } from '@/types/investments';

const MS_PER_DAY = 86_400_000;

export function daysBetween(start: Date, end: Date): number {
  const s = new Date(start);
  const e = new Date(end);
  s.setHours(0, 0, 0, 0);
  e.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((e.getTime() - s.getTime()) / MS_PER_DAY));
}

/** Annual rate as decimal (e.g. 0.1415 = 14.15% a.a.) */
export function resolveAnnualRate(
  rateType: RateType | null,
  cdiAnnual: number,
  cdiPercent: number | null,
  fixedAnnualRate: number | null
): number {
  if (rateType === 'fixed_annual' && fixedAnnualRate != null) {
    return fixedAnnualRate > 1 ? fixedAnnualRate / 100 : fixedAnnualRate;
  }
  if (rateType === 'cdi_percent' && cdiPercent != null) {
    return cdiAnnual * (cdiPercent / 100);
  }
  return 0;
}

/** Compound approximation: V = P × (1 + r)^(d/365) */
export function estimateFixedIncomeValue(
  initialValue: number,
  annualRate: number,
  startDate: string,
  asOf: Date = new Date()
): number {
  const days = daysBetween(new Date(startDate), asOf);
  if (days <= 0 || annualRate <= 0) return initialValue;
  return initialValue * Math.pow(1 + annualRate, days / 365);
}

/** Daily rate from annual (approximation). */
export function dailyRateFromAnnual(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 365) - 1;
}

/** Projected gain in the next 30 days from current value. */
export function projectMonthlyGain(currentValue: number, annualRate: number): number {
  if (annualRate <= 0) return 0;
  return currentValue * (Math.pow(1 + annualRate, 30 / 365) - 1);
}

export function computeFiiValue(quantity: number, currentQuote: number): number {
  return quantity * currentQuote;
}

export function computeReturnPct(initial: number, current: number): number {
  if (initial <= 0) return 0;
  return ((current - initial) / initial) * 100;
}

export function resolveCurrentValue(
  investment: Omit<Investment, 'currentValue' | 'estimatedReturnPct'>,
  cdiAnnual: number
): number {
  if (investment.type === 'fii') {
    const q = investment.quantity ?? 0;
    const quote = investment.currentQuote ?? 0;
    return computeFiiValue(q, quote);
  }

  if (investment.manualCurrentValue != null && investment.manualCurrentValue > 0) {
    return investment.manualCurrentValue;
  }

  const annual = resolveAnnualRate(
    investment.rateType,
    cdiAnnual,
    investment.cdiPercent,
    investment.fixedAnnualRate
  );

  return estimateFixedIncomeValue(
    investment.initialValue,
    annual,
    investment.startDate
  );
}

export function subtypeLabel(subtype: string | null): string {
  if (subtype === 'cdb') return 'CDB';
  if (subtype === 'savings') return 'Caixinha';
  return 'Renda fixa';
}

export function typeLabel(type: Investment['type']): string {
  return type === 'fii' ? 'FII' : 'Renda fixa';
}
