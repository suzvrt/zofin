import { getThemeTokens } from '@/constants/theme';

const { charts, colors } = getThemeTokens();

export const CARD_COLORS = [
  charts.category[0],
  charts.category[2],
  colors.expense,
  charts.category[4],
  charts.category[1],
  charts.category[3],
] as const;
