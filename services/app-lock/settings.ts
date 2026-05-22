import db from '@/database';

import { KEY_APP_LOCK_ENABLED } from './constants';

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

export function getAppLockEnabled(): boolean {
  const raw = readKey(KEY_APP_LOCK_ENABLED);
  return raw === '1' || raw === 'true';
}

export function setAppLockEnabled(enabled: boolean): void {
  writeKey(KEY_APP_LOCK_ENABLED, enabled ? '1' : '0');
}
