import { spacing, font } from '@/constants/theme';

/** Line box for tab screen titles (font.xxl + bold). */
export const TAB_SCREEN_TITLE_LINE_HEIGHT = Math.round(font.xxl * 1.2);

/** Espaço entre a barra de status e o título nas 4 abas principais. */
export const MAIN_TAB_STATUS_BAR_GAP = spacing.md;

export function mainTabContentPaddingTop(safeAreaTop: number): number {
  return safeAreaTop + MAIN_TAB_STATUS_BAR_GAP;
}

/** Shared title block — same vertical space for skeleton and loaded Text. */
export const tabScreenTitleBlock = {
  marginTop: spacing.md,
  marginBottom: spacing.md,
  minHeight: TAB_SCREEN_TITLE_LINE_HEIGHT,
  justifyContent: 'center' as const,
};

/** Cabeçalho das abas principais (topo já vem do padding do scroll). */
export const mainTabScreenTitleBlock = {
  marginTop: 0,
  marginBottom: spacing.md,
  minHeight: TAB_SCREEN_TITLE_LINE_HEIGHT,
  justifyContent: 'center' as const,
};

export const tabListContentBase = {
  paddingHorizontal: spacing.md,
  paddingBottom: 100,
} as const;
