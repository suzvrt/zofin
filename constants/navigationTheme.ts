import { DarkTheme, type Theme } from '@react-navigation/native';

import { colors } from '@/constants/theme';

/** Navigation theme aligned with app surfaces — avoids white flashes during stack transitions. */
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
