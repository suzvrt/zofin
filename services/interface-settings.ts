import db from '@/database';
import type { AccentId, AppearancePreference } from '@/constants/theme';
import { ACCENT_IDS, DEFAULT_ACCENT, DEFAULT_APPEARANCE } from '@/constants/theme';

const KEY_GLASS_UI = 'glass_ui_enabled';
const KEY_APP_THEME = 'app_theme';
const KEY_APP_APPEARANCE = 'app_appearance';
const KEY_APP_ACCENT = 'app_accent';

const APPEARANCE_VALUES: AppearancePreference[] = ['light', 'dark', 'system'];
const ACCENT_VALUES: readonly AccentId[] = ACCENT_IDS;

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

/** @deprecated Legacy theme name — migrated to appearance + accent. */
export function getAppThemeName(): string | null {
  return readKey(KEY_APP_THEME);
}

/** @deprecated */
export function setAppThemeName(themeName: string): void {
  writeKey(KEY_APP_THEME, themeName);
}

function migrateLegacyTheme(): void {
  const legacy = readKey(KEY_APP_THEME);
  if (!legacy) return;
  if (!readKey(KEY_APP_APPEARANCE)) {
    writeKey(KEY_APP_APPEARANCE, DEFAULT_APPEARANCE);
  }
  if (!readKey(KEY_APP_ACCENT)) {
    writeKey(KEY_APP_ACCENT, DEFAULT_ACCENT);
  }
  writeKey(KEY_APP_THEME, null);
}

export function getAppAppearance(): AppearancePreference {
  migrateLegacyTheme();
  const raw = readKey(KEY_APP_APPEARANCE);
  if (raw && APPEARANCE_VALUES.includes(raw as AppearancePreference)) {
    return raw as AppearancePreference;
  }
  return DEFAULT_APPEARANCE;
}

export function setAppAppearance(appearance: AppearancePreference): void {
  writeKey(KEY_APP_APPEARANCE, appearance);
}

export function getAppAccent(): AccentId {
  migrateLegacyTheme();
  const raw = readKey(KEY_APP_ACCENT);
  if (raw && ACCENT_VALUES.includes(raw as AccentId)) {
    return raw as AccentId;
  }
  return DEFAULT_ACCENT;
}

export function setAppAccent(accent: AccentId): void {
  writeKey(KEY_APP_ACCENT, accent);
}
