import type { AccountType, YieldType } from '@/types';
import {
  dailyRateFromAnnual,
  projectMonthlyGain,
  resolveAnnualRate,
} from '@/utils/investment-calculations';

export type YieldAccountConfig = {
  accountType: AccountType;
  yieldType: YieldType | null;
  percentageOfCDI: number | null;
  fixedAnnualRate: number | null;
};

export function isYieldAccount(config: YieldAccountConfig): boolean {
  return config.accountType === 'yield_account';
}

export function isYieldConfigured(config: YieldAccountConfig): boolean {
  if (!isYieldAccount(config)) return false;
  if (config.yieldType === 'cdi_percent') {
    return config.percentageOfCDI != null && config.percentageOfCDI > 0;
  }
  if (config.yieldType === 'fixed_annual') {
    return config.fixedAnnualRate != null && config.fixedAnnualRate > 0;
  }
  return false;
}

export function resolveAccountAnnualRate(
  config: YieldAccountConfig,
  cdiAnnual: number
): number {
  if (!isYieldConfigured(config)) return 0;
  return resolveAnnualRate(
    config.yieldType,
    cdiAnnual,
    config.percentageOfCDI,
    config.fixedAnnualRate
  );
}

/** Estimated daily yield from current balance — projection only. */
export function estimateDailyYield(
  currentBalance: number,
  config: YieldAccountConfig,
  cdiAnnual: number
): number {
  if (currentBalance <= 0) return 0;
  const annual = resolveAccountAnnualRate(config, cdiAnnual);
  if (annual <= 0) return 0;
  return currentBalance * dailyRateFromAnnual(annual);
}

/** Estimated monthly yield (~30 days) — projection only. */
export function estimateMonthlyYield(
  currentBalance: number,
  config: YieldAccountConfig,
  cdiAnnual: number
): number {
  if (currentBalance <= 0) return 0;
  const annual = resolveAccountAnnualRate(config, cdiAnnual);
  if (annual <= 0) return 0;
  return projectMonthlyGain(currentBalance, annual);
}

export function accountTypeLabel(type: AccountType): string {
  return type === 'yield_account' ? 'Conta remunerada' : 'Conta comum';
}

export function yieldRateLabel(
  config: YieldAccountConfig,
  cdiAnnualPercent: number
): string | null {
  if (!isYieldConfigured(config)) return null;
  if (config.yieldType === 'cdi_percent') {
    return `${config.percentageOfCDI}% do CDI (${cdiAnnualPercent.toFixed(2)}% a.a.)`;
  }
  if (config.yieldType === 'fixed_annual') {
    const rate =
      config.fixedAnnualRate! > 1
        ? config.fixedAnnualRate!
        : config.fixedAnnualRate! * 100;
    return `${rate.toFixed(2)}% a.a.`;
  }
  return null;
}
