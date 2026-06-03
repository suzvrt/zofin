import db from '@/database';
import type { FinancialCycleSettings, FinancialCycleType } from '@/types/financial-cycle';
import type { SalaryCycleSettings } from '@/types/salary-cycle';

const KEYS = {
  payDay: 'salary_pay_day',
  incomeLabel: 'salary_income_label',
  averageSalary: 'salary_average_amount',
  cycleSavingsGoal: 'cycle_savings_goal',
  cycleType: 'financial_cycle_type',
  customCycleStart: 'financial_cycle_custom_start',
  customCycleEnd: 'financial_cycle_custom_end',
  homePendingBannerDismissed: 'home_pending_banner_dismissed',
} as const;

function readKey(key: string): string | null {
  const row = db.getFirstSync<{ value: string }>(
    'SELECT value FROM financial_settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

function writeKey(key: string, value: string | null): void {
  if (value == null || value === '') {
    db.runSync('DELETE FROM financial_settings WHERE key = ?', [key]);
    return;
  }
  db.runSync(
    `INSERT INTO financial_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}

function parseCycleType(raw: string | null): FinancialCycleType {
  if (raw === 'calendar' || raw === 'custom' || raw === 'salary') return raw;
  return 'salary';
}

export function getFinancialCycleSettings(): FinancialCycleSettings | null {
  const payDayRaw = readKey(KEYS.payDay);
  const cycleTypeRaw = readKey(KEYS.cycleType);
  const cycleType = parseCycleType(cycleTypeRaw);

  if (cycleType === 'calendar') {
    const labelRaw = readKey(KEYS.incomeLabel);
    const averageRaw = readKey(KEYS.averageSalary);
    const averageParsed = averageRaw != null ? parseFloat(averageRaw) : NaN;
    return {
      cycleType: 'calendar',
      payDay: null,
      incomeLabel: labelRaw?.trim() ? labelRaw.trim() : null,
      averageIncomeAmount:
        !isNaN(averageParsed) && averageParsed > 0 ? averageParsed : null,
      customCycleStart: null,
      customCycleEnd: null,
    };
  }

  if (cycleType === 'custom') {
    const start = readKey(KEYS.customCycleStart);
    const end = readKey(KEYS.customCycleEnd);
    if (!start || !end) return null;
    const labelRaw = readKey(KEYS.incomeLabel);
    const averageRaw = readKey(KEYS.averageSalary);
    const averageParsed = averageRaw != null ? parseFloat(averageRaw) : NaN;
    return {
      cycleType: 'custom',
      payDay: null,
      incomeLabel: labelRaw?.trim() ? labelRaw.trim() : null,
      averageIncomeAmount:
        !isNaN(averageParsed) && averageParsed > 0 ? averageParsed : null,
      customCycleStart: start,
      customCycleEnd: end,
    };
  }

  if (!payDayRaw) return null;
  const payDay = parseInt(payDayRaw, 10);
  if (isNaN(payDay) || payDay < 1 || payDay > 31) return null;

  const labelRaw = readKey(KEYS.incomeLabel);
  const averageRaw = readKey(KEYS.averageSalary);
  const averageParsed = averageRaw != null ? parseFloat(averageRaw) : NaN;

  return {
    cycleType: 'salary',
    payDay,
    incomeLabel: labelRaw?.trim() ? labelRaw.trim() : null,
    averageIncomeAmount:
      !isNaN(averageParsed) && averageParsed > 0 ? averageParsed : null,
    customCycleStart: null,
    customCycleEnd: null,
  };
}

export function isFinancialCycleConfigured(): boolean {
  return getFinancialCycleSettings() != null;
}

export function saveFinancialCycleSettings(input: FinancialCycleSettings): void {
  writeKey(KEYS.cycleType, input.cycleType);
  writeKey(KEYS.incomeLabel, input.incomeLabel);
  writeKey(
    KEYS.averageSalary,
    input.averageIncomeAmount != null && input.averageIncomeAmount > 0
      ? String(input.averageIncomeAmount)
      : null
  );

  if (input.cycleType === 'calendar') {
    writeKey(KEYS.payDay, null);
    writeKey(KEYS.customCycleStart, null);
    writeKey(KEYS.customCycleEnd, null);
    return;
  }

  if (input.cycleType === 'custom') {
    if (!input.customCycleStart || !input.customCycleEnd) {
      throw new Error('Informe início e fim do ciclo personalizado.');
    }
    writeKey(KEYS.customCycleStart, input.customCycleStart);
    writeKey(KEYS.customCycleEnd, input.customCycleEnd);
    writeKey(KEYS.payDay, null);
    return;
  }

  if (input.payDay == null || input.payDay < 1 || input.payDay > 31) {
    throw new Error('Informe um dia de recebimento entre 1 e 31.');
  }
  writeKey(KEYS.payDay, String(input.payDay));
  writeKey(KEYS.customCycleStart, null);
  writeKey(KEYS.customCycleEnd, null);
}

export function clearFinancialCycleSettings(): void {
  writeKey(KEYS.payDay, null);
  writeKey(KEYS.incomeLabel, null);
  writeKey(KEYS.averageSalary, null);
  writeKey(KEYS.cycleType, null);
  writeKey(KEYS.customCycleStart, null);
  writeKey(KEYS.customCycleEnd, null);
}

/** @deprecated Use getFinancialCycleSettings */
export function getSalaryCycleSettings(): SalaryCycleSettings | null {
  const settings = getFinancialCycleSettings();
  if (!settings || settings.cycleType !== 'salary' || settings.payDay == null) {
    return null;
  }
  return {
    payDay: settings.payDay,
    incomeLabel: settings.incomeLabel,
    averageSalaryAmount: settings.averageIncomeAmount,
  };
}

export function isSalaryCycleConfigured(): boolean {
  return isFinancialCycleConfigured();
}

/** @deprecated Use saveFinancialCycleSettings */
export function saveSalaryCycleSettings(input: SalaryCycleSettings): void {
  saveFinancialCycleSettings({
    cycleType: 'salary',
    payDay: input.payDay,
    incomeLabel: input.incomeLabel,
    averageIncomeAmount: input.averageSalaryAmount,
    customCycleStart: null,
    customCycleEnd: null,
  });
}

/** @deprecated Use clearFinancialCycleSettings */
export function clearSalaryCycleSettings(): void {
  clearFinancialCycleSettings();
}

/** Meta de economia desejada até o próximo salário (padrão 0). */
export function getCycleSavingsGoal(): number {
  const raw = readKey(KEYS.cycleSavingsGoal);
  if (!raw) return 0;
  const parsed = parseFloat(raw);
  return !isNaN(parsed) && parsed > 0 ? parsed : 0;
}

export function setCycleSavingsGoal(amount: number): void {
  if (amount < 0) throw new Error('Informe um valor válido.');
  writeKey(KEYS.cycleSavingsGoal, amount > 0 ? String(amount) : null);
}

/** Banner de pendências oculto na home (continua no ícone do header). */
export function isHomePendingBannerDismissed(): boolean {
  return readKey(KEYS.homePendingBannerDismissed) === '1';
}

export function dismissHomePendingBanner(): void {
  writeKey(KEYS.homePendingBannerDismissed, '1');
}

export function clearHomePendingBannerDismissed(): void {
  writeKey(KEYS.homePendingBannerDismissed, null);
}
