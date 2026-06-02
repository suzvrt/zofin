import { useMemo } from 'react';

import type { ThemeColors, ThemeTokens } from '@/constants/theme';
import { useAppTheme } from '@/providers/AppThemeProvider';

export type UseThemeResult = ThemeTokens & {
  colors: ThemeColors;
  themeKey: string;
};

export function useTheme(): UseThemeResult {
  const { theme, themeKey } = useAppTheme();
  return useMemo(
    () => ({
      ...theme,
      colors: theme.colors,
      themeKey,
    }),
    [theme, themeKey]
  );
}
