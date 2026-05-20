import db from '@/database';

const CDI_KEY = 'cdi_annual_rate';
const DEFAULT_CDI = 0.1415;

export function getCdiAnnualRate(): number {
  const row = db.getFirstSync<{ value: string }>(
    'SELECT value FROM investment_settings WHERE key = ?',
    [CDI_KEY]
  );
  if (!row) return DEFAULT_CDI;
  const parsed = parseFloat(row.value);
  return isNaN(parsed) ? DEFAULT_CDI : parsed;
}

/** Accepts percent (14.15) or decimal (0.1415). */
export function setCdiAnnualRate(input: number): void {
  const rate = input > 1 ? input / 100 : input;
  db.runSync(
    `INSERT INTO investment_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [CDI_KEY, String(rate)]
  );
}

export function getCdiAnnualRatePercent(): number {
  return getCdiAnnualRate() * 100;
}

/** Alias — CDI global manual (mesmo valor usado em investimentos e contas remuneradas). */
export const getCurrentCDI = getCdiAnnualRatePercent;
export const setCurrentCDI = setCdiAnnualRate;
