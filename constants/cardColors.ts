import type { ThemeTokens } from '@/constants/theme';
import { getThemeTokens } from '@/constants/theme';

export function getCardColors(theme: ThemeTokens = getThemeTokens()): readonly string[] {
  const { charts, colors } = theme;
  return [
    charts.category[0],
    charts.category[2],
    colors.expense,
    charts.category[4],
    charts.category[1],
    charts.category[3],
  ];
}

/** @deprecated Use getCardColors(theme) with active theme. */
export const CARD_COLORS = getCardColors();
