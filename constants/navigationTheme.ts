import { DarkTheme, type Theme } from '@react-navigation/native';

import { getThemeTokens, type ThemeColors } from '@/constants/theme';

/** Navigation theme aligned with app surfaces — avoids white flashes during stack transitions. */
export function buildAppNavigationTheme(colors: ThemeColors): Theme {
  return {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.expense,
    },
  };
}

/** Backwards compatibility for modules importing a static theme object. */
const { colors } = getThemeTokens();
export const AppNavigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.expense,
  },
};
