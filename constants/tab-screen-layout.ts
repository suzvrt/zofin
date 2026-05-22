import { spacing, font } from '@/constants/theme';

/** Line box for tab screen titles (font.xxl + bold). */
export const TAB_SCREEN_TITLE_LINE_HEIGHT = Math.round(font.xxl * 1.2);

/** Shared title block — same vertical space for skeleton and loaded Text. */
export const tabScreenTitleBlock = {
  marginTop: spacing.md,
  marginBottom: spacing.md,
  minHeight: TAB_SCREEN_TITLE_LINE_HEIGHT,
  justifyContent: 'center' as const,
};

export const tabListContentBase = {
  paddingHorizontal: spacing.md,
  paddingBottom: 100,
} as const;
