import React, { createContext, useContext, useMemo, useState } from 'react';

import {
  getActiveThemeName,
  getThemeTokens,
  setActiveThemeName,
  type ThemeName,
  type ThemeTokens,
  themes,
} from '@/constants/theme';
import { getAppThemeName, setAppThemeName } from '@/services/interface-settings';

type AppThemeContextValue = {
  themeName: ThemeName;
  theme: ThemeTokens;
  setThemeName: (name: ThemeName) => void;
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

function resolveInitialTheme(): ThemeName {
  const persisted = getAppThemeName();
  if (persisted && persisted in themes) {
    const parsed = persisted as ThemeName;
    setActiveThemeName(parsed);
    return parsed;
  }
  return getActiveThemeName();
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeName, setThemeNameState] = useState<ThemeName>(resolveInitialTheme);

  function setThemeName(name: ThemeName) {
    setAppThemeName(name);
    setActiveThemeName(name);
    setThemeNameState(name);
  }

  const value = useMemo(
    () => ({
      themeName,
      theme: getThemeTokens(themeName),
      setThemeName,
    }),
    [themeName]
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
