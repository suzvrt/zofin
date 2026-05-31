import db from '@/database';

const WEALTH_INIT_KEY = 'wealth_history_initialized';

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

export function isWealthHistoryInitialized(): boolean {
  return readKey(WEALTH_INIT_KEY) === '1';
}

export function markWealthHistoryInitialized(): void {
  writeKey(WEALTH_INIT_KEY, '1');
}

export function clearWealthHistoryInitialized(): void {
  db.runSync('DELETE FROM financial_settings WHERE key = ?', [WEALTH_INIT_KEY]);
}
