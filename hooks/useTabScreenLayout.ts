import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabListContentBase } from '@/constants/tab-screen-layout';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

type Options = {
  /** Matches FlatList contentContainerStyle gap on accounts / transactions. */
  listGap?: boolean;
};

/**
 * Stable top inset for tab lists: SafeAreaView handles bottom/sides only;
 * FlatList gets explicit paddingTop so skeleton and loaded content align.
 */
export function useTabScreenLayout(options?: Options) {
  const insets = useSafeAreaInsets();
  const { colors, themeKey } = useTheme();

  return useMemo(
    () => ({
      safeEdges: ['bottom', 'left', 'right'] as const,
      listStyle: {
        flex: 1,
        paddingTop: insets.top,
        backgroundColor: colors.background,
      } satisfies StyleProp<ViewStyle>,
      contentContainerStyle: {
        ...tabListContentBase,
        ...(options?.listGap ? { gap: spacing.sm } : null),
      },
      flatListProps: {
        contentInsetAdjustmentBehavior: 'never' as const,
        automaticallyAdjustsScrollIndicatorInsets: false,
        scrollIndicatorInsets: { top: insets.top },
      },
    }),
    [insets.top, colors.background, themeKey, options?.listGap]
  );
}
