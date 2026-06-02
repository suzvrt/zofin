import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { radius } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  /** 0–1 */
  progress: number;
  color?: string;
};

/** Barra de uso fina e discreta (cartões, limites). */
export function DiscreetPercentBar({ progress, color }: Props) {
  const { colors } = useTheme();
  const fillColor = color ?? colors.primary;
  const styles = useThemedStyles(createStyles);


  const pct = Math.min(Math.max(progress, 0), 1);

  return (
    <View style={styles.track}>
      <View
        style={[
          styles.fill,
          {
            width: `${pct * 100}%`,
            backgroundColor: fillColor,
          },
        ]}
      />
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  track: {
    height: 3,
    backgroundColor: c.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
    opacity: 0.85,
  },
  fill: {
    height: '100%',
    borderRadius: radius.sm,
    opacity: 0.75,
  },
});
}


