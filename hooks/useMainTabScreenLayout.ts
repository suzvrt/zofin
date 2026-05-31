import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  mainTabContentPaddingTop,
  tabListContentBase,
} from '@/constants/tab-screen-layout';
import { colors, spacing } from '@/constants/theme';

type Options = {
  /** Espaço extra no fim do scroll (ex.: FAB na home). */
  contentPaddingBottom?: number;
  /** Gap entre itens (FlatList ou ScrollView). */
  listGap?: boolean;
  /** Gap vertical entre blocos no ScrollView (ex.: Plano). */
  contentGap?: number;
};

/**
 * Layout compartilhado das abas Plano, Compromissos, Carteira e Mais:
 * safe area só nas laterais e embaixo; topo = inset + gap fixo no conteúdo.
 */
export function useMainTabScreenLayout(options?: Options) {
  const insets = useSafeAreaInsets();

  return useMemo(
    () => ({
      safeEdges: ['bottom', 'left', 'right'] as const,
      scrollStyle: {
        flex: 1,
        backgroundColor: colors.background,
      } satisfies StyleProp<ViewStyle>,
      listStyle: {
        flex: 1,
        backgroundColor: colors.background,
      } satisfies StyleProp<ViewStyle>,
      contentContainerStyle: {
        paddingHorizontal: tabListContentBase.paddingHorizontal,
        paddingTop: mainTabContentPaddingTop(insets.top),
        paddingBottom: options?.contentPaddingBottom ?? tabListContentBase.paddingBottom,
        ...(options?.listGap ? { gap: spacing.sm } : null),
        ...(options?.contentGap != null ? { gap: options.contentGap } : null),
      },
      flatListProps: {
        contentInsetAdjustmentBehavior: 'never' as const,
        automaticallyAdjustsScrollIndicatorInsets: false,
        scrollIndicatorInsets: { top: insets.top },
      },
      statusBarInset: insets.top,
    }),
    [insets.top, options?.contentPaddingBottom, options?.listGap, options?.contentGap]
  );
}
