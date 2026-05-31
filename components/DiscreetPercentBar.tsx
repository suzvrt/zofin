import React from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';

type Props = {
  /** 0–1 */
  progress: number;
  color?: string;
};

/** Barra de uso fina e discreta (cartões, limites). */
export function DiscreetPercentBar({ progress, color = colors.primary }: Props) {
  const pct = Math.min(Math.max(progress, 0), 1);

  return (
    <View style={styles.track}>
      <View
        style={[
          styles.fill,
          {
            width: `${pct * 100}%`,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 3,
    backgroundColor: colors.border,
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
