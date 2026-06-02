import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

/** Altura fixa da seção (divider + linha de %) para animação de colapso. */
const SECTION_HEIGHT = 72;
const ANIM_MS = 220;

type Props = {
  visible: boolean;
  liquidShare: number;
  investmentsShare: number;
  dividerColor: string;
};

export function WealthSplitCollapsible({visible,
  liquidShare,
  investmentsShare,
  dividerColor,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const progress = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, {
      duration: ANIM_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [visible, progress]);

  const containerStyle = useAnimatedStyle(() => ({
    height: progress.value * SECTION_HEIGHT,
    opacity: progress.value,
    overflow: 'hidden' as const,
  }));

  return (
    <Animated.View style={containerStyle} pointerEvents={visible ? 'auto' : 'none'}>
      <View style={[styles.divider, { backgroundColor: dividerColor }]} />
      <View style={styles.splitRow}>
        <View style={styles.splitCell}>
          <Text style={styles.splitLabel}>Disponível</Text>
          <Text style={styles.splitValue}>{liquidShare.toFixed(0)}%</Text>
        </View>
        <View style={[styles.splitDivider, { backgroundColor: dividerColor }]} />
        <View style={styles.splitCell}>
          <Text style={styles.splitLabel}>Investido</Text>
          <Text style={[styles.splitValue, { color: colors.primary }]}>
            {investmentsShare.toFixed(0)}%
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  divider: { height: 1, marginBottom: spacing.md },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  splitCell: { flex: 1, gap: spacing.xs },
  splitDivider: { width: 1, height: 36, marginHorizontal: spacing.md },
  splitLabel: {
    color: c.textMuted,
    fontSize: font.sm,
  },
  splitValue: {
    color: c.income,
    fontSize: font.xl,
    fontWeight: '700',
  },
});
}


