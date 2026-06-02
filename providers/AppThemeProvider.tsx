import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import {
  buildThemeTokens,
  getActiveTheme,
  resolveAppearance,
  setActiveTheme,
  type AccentId,
  type AppearancePreference,
  type ResolvedScheme,
  type ThemeTokens,
} from '@/constants/theme';
import {
  getAppAccent,
  getAppAppearance,
  setAppAccent as persistAccent,
  setAppAppearance as persistAppearance,
} from '@/services/interface-settings';

type AppThemeContextValue = {
  appearance: AppearancePreference;
  accent: AccentId;
  resolvedScheme: ResolvedScheme;
  theme: ThemeTokens;
  themeKey: string;
  setAppearance: (appearance: AppearancePreference) => void;
  setAccent: (accent: AccentId) => void;
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

function buildThemeKey(appearance: AppearancePreference, accent: AccentId, resolved: ResolvedScheme) {
  return `${appearance}-${resolved}-${accent}`;
}

function resolveTheme(
  appearance: AppearancePreference,
  accent: AccentId,
  systemScheme: ResolvedScheme | null | undefined
): { theme: ThemeTokens; resolvedScheme: ResolvedScheme; themeKey: string } {
  const resolvedScheme = resolveAppearance(appearance, systemScheme);
  const theme = buildThemeTokens(resolvedScheme, accent);
  setActiveTheme(theme);
  return {
    theme,
    resolvedScheme,
    themeKey: buildThemeKey(appearance, accent, resolvedScheme),
  };
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [appearance, setAppearanceState] = useState<AppearancePreference>(getAppAppearance);
  const [accent, setAccentState] = useState<AccentId>(getAppAccent);

  const { theme, resolvedScheme, themeKey } = useMemo(
    () => resolveTheme(appearance, accent, systemScheme),
    [appearance, accent, systemScheme]
  );

  const setAppearance = useCallback((next: AppearancePreference) => {
    persistAppearance(next);
    setAppearanceState(next);
  }, []);

  const setAccent = useCallback((next: AccentId) => {
    persistAccent(next);
    setAccentState(next);
  }, []);

  const value = useMemo(
    () => ({
      appearance,
      accent,
      resolvedScheme,
      theme,
      themeKey,
      setAppearance,
      setAccent,
    }),
    [appearance, accent, resolvedScheme, theme, themeKey, setAppearance, setAccent]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppThemeContextValue {
  const ctx = useContext(AppThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within AppThemeProvider');
  }
  return ctx;
}

/** Non-hook access for module init (prefer useTheme in components). */
export function getAppThemeSnapshot(): ThemeTokens {
  return getActiveTheme();
}
