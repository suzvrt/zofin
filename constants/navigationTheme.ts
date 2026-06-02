import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

import type { ResolvedScheme, ThemeColors } from '@/constants/theme';
import { getThemeTokens } from '@/constants/theme';

/** Navigation theme aligned with app surfaces — avoids white flashes during stack transitions. */
export function buildAppNavigationTheme(
  colors: ThemeColors,
  scheme: ResolvedScheme = 'dark'
): Theme {
  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.expense,
    },
  };
}

/** @deprecated Use buildAppNavigationTheme from useTheme colors. */
const { colors } = getThemeTokens();
export const AppNavigationTheme: Theme = buildAppNavigationTheme(colors, 'dark');
