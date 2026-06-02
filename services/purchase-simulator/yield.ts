import type { InvestmentReference } from './types';

/** Aproximação de dias por mês usada para enquadrar o IR regressivo. */
export const DAYS_PER_MONTH = 30;

/** Rendimento mensal fixo da poupança (0,5% a.m.), independente do CDI. */
export const POUPANCA_MONTHLY_RATE = 0.005;

/** Taxa anual efetiva (decimal) → taxa mensal equivalente: (1+i)^(1/12) − 1. */
export function annualToMonthlyRate(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

/** Taxa mensal do investimento de referência. CDB usa % do CDI; poupança é fixa. */
export function referenceMonthlyRate(
  ref: InvestmentReference,
  cdiAnnual: number
): number {
  if (ref.kind === 'poupanca') return POUPANCA_MONTHLY_RATE;
  const effectiveAnnual = cdiAnnual * (ref.cdiPercent / 100);
  return annualToMonthlyRate(effectiveAnnual);
}

export interface BalanceProjection {
  /** Saldo ao fim de cada mês (índice 0 = inicial, antes de qualquer débito). */
  balances: number[];
  /** Rendimento bruto acumulado ao longo do período. */
  grossYield: number;
}

/**
 * Projeta o saldo de um capital que rende `monthlyRate` ao mês enquanto sofre um
 * débito fixo (`monthlyDebit`, ex.: a parcela). O saldo nunca fica negativo:
 * quando o capital se esgota, deixa de render (parcelas seguintes vêm da renda).
 */
export function projectBalance(
  initial: number,
  monthlyDebit: number,
  monthlyRate: number,
  months: number
): BalanceProjection {
  const balances: number[] = [Math.max(0, initial)];
  let grossYield = 0;

  for (let m = 1; m <= months; m++) {
    const prev = balances[m - 1];
    const interest = prev * monthlyRate;
    grossYield += interest;
    balances.push(Math.max(0, prev + interest - monthlyDebit));
  }

  return { balances, grossYield };
}

/** Prazo total da aplicação em dias, usado para a faixa de IR (prazo agregado). */
export function holdingDaysFor(months: number): number {
  return months * DAYS_PER_MONTH;
}
