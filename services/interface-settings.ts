import db from '@/database';

const KEY_GLASS_UI = 'glass_ui_enabled';
const KEY_APP_THEME = 'app_theme';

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

export function getGlassUiEnabled(): boolean {
  const raw = readKey(KEY_GLASS_UI);
  return raw === '1' || raw === 'true';
}

export function setGlassUiEnabled(enabled: boolean): void {
  writeKey(KEY_GLASS_UI, enabled ? '1' : '0');
}

export function getAppThemeName(): string | null {
  return readKey(KEY_APP_THEME);
}

export function setAppThemeName(themeName: string): void {
  writeKey(KEY_APP_THEME, themeName);
}
