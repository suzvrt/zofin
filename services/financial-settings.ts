import db from '@/database';
import type { SalaryCycleSettings } from '@/types/salary-cycle';

const KEYS = {
  payDay: 'salary_pay_day',
  incomeLabel: 'salary_income_label',
  averageSalary: 'salary_average_amount',
  cycleSavingsGoal: 'cycle_savings_goal',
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

export function getSalaryCycleSettings(): SalaryCycleSettings | null {
  const payDayRaw = readKey(KEYS.payDay);
  if (!payDayRaw) return null;

  const payDay = parseInt(payDayRaw, 10);
  if (isNaN(payDay) || payDay < 1 || payDay > 31) return null;

  const labelRaw = readKey(KEYS.incomeLabel);
  const averageRaw = readKey(KEYS.averageSalary);
  const averageParsed = averageRaw != null ? parseFloat(averageRaw) : NaN;

  return {
    payDay,
    incomeLabel: labelRaw?.trim() ? labelRaw.trim() : null,
    averageSalaryAmount:
      !isNaN(averageParsed) && averageParsed > 0 ? averageParsed : null,
  };
}

export function isSalaryCycleConfigured(): boolean {
  return getSalaryCycleSettings() != null;
}

export function saveSalaryCycleSettings(input: SalaryCycleSettings): void {
  if (input.payDay < 1 || input.payDay > 31) {
    throw new Error('Informe um dia de recebimento entre 1 e 31.');
  }

  writeKey(KEYS.payDay, String(input.payDay));
  writeKey(KEYS.incomeLabel, input.incomeLabel);
  writeKey(
    KEYS.averageSalary,
    input.averageSalaryAmount != null && input.averageSalaryAmount > 0
      ? String(input.averageSalaryAmount)
      : null
  );
}

export function clearSalaryCycleSettings(): void {
  writeKey(KEYS.payDay, null);
  writeKey(KEYS.incomeLabel, null);
  writeKey(KEYS.averageSalary, null);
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
