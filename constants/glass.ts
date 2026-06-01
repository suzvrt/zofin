import { Platform } from 'react-native';

import { getThemeTokens } from '@/constants/theme';

const { colors, radius, spacing } = getThemeTokens();

export type GlassVariant = 'base' | 'elevated';

type GlassTokens = {
  border: string;
  divider: string;
  shimmer: string;
  iosBlurIntensity: number;
  androidBackground: string;
};

/**
 * Neutral glass — no saturated tints. Primary accent only on `elevated` borders.
 */
export const glassVariants: Record<GlassVariant, GlassTokens> = {
  base: {
    border: 'rgba(255, 255, 255, 0.14)',
    divider: 'rgba(255, 255, 255, 0.10)',
    shimmer: 'rgba(255, 255, 255, 0.28)',
    iosBlurIntensity: 48,
    androidBackground: 'rgba(29, 33, 40, 0.82)',
  },
  elevated: {
    border: colors.primaryMuted,
    divider: 'rgba(255, 255, 255, 0.12)',
    shimmer: 'rgba(255, 255, 255, 0.32)',
    iosBlurIntensity: 52,
    androidBackground: 'rgba(23, 26, 32, 0.88)',
  },
};

export const glassCardLayout = {
  borderRadius: radius.lg,
  padding: spacing.md,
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

/** Screen backdrop — depth without loud color blobs. */
export const glassScreenBackdrop = {
  gradient: [colors.background, '#13161C', colors.background] as const,
  blobPrimary: 'rgba(139, 147, 255, 0.055)',
  blobSecondary: 'rgba(127, 165, 141, 0.035)',
};
