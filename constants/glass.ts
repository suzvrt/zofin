import { Platform } from 'react-native';

import type { GlassVariant, ThemeGlass, ThemeTokens } from '@/constants/theme';
import { getThemeTokens } from '@/constants/theme';

export type { GlassVariant };

export function getGlassVariants(theme: ThemeTokens = getThemeTokens()): ThemeGlass {
  return theme.glass;
}

const defaultTheme = getThemeTokens();

/** @deprecated Use getGlassVariants(useTheme()) or theme.glass from context. */
export const glassVariants = defaultTheme.glass;

export const glassCardLayout = {
  borderRadius: defaultTheme.radius.lg,
  padding: defaultTheme.spacing.md,
  borderWidth: 1,
};

export const glassShadow = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
  },
  android: {
    elevation: 6,
  },
  default: {},
});

/** @deprecated Use theme.glass.screenBackdrop */
export const glassScreenBackdrop = defaultTheme.glass.screenBackdrop;
