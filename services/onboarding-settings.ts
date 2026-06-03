import db from '@/database';

const ONBOARDING_COMPLETED_KEY = 'onboarding_v1_completed';

function readKey(key: string): string | null {
  const row = db.getFirstSync<{ value: string }>(
    'SELECT value FROM financial_settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

function writeKey(key: string, value: string): void {
  db.runSync(
    `INSERT INTO financial_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}

export function isOnboardingCompleted(): boolean {
  return readKey(ONBOARDING_COMPLETED_KEY) === '1';
}

export function markOnboardingCompleted(): void {
  writeKey(ONBOARDING_COMPLETED_KEY, '1');
}

/** Uso interno / debug — retestar onboarding sem UI. */
export function clearOnboardingCompleted(): void {
  db.runSync('DELETE FROM financial_settings WHERE key = ?', [
    ONBOARDING_COMPLETED_KEY,
  ]);
}
