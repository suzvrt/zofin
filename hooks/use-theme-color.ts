import type { ThemeColors } from '@/constants/theme';
import { useAppTheme } from '@/providers/AppThemeProvider';

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof ThemeColors = 'text'
) {
  const { theme, resolvedScheme } = useAppTheme();
  const fromProps = props[resolvedScheme];
  if (fromProps) {
    return fromProps;
  }
  return theme.colors[colorName];
}
