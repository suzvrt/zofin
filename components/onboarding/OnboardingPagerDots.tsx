import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  count: number;
  activeIndex: number;
};

export function OnboardingPagerDots({ count, activeIndex }: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={[styles.dot, index === activeIndex && styles.dotActive]}
          accessibilityRole="tab"
          accessibilityState={{ selected: index === activeIndex }}
        />
      ))}
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.border,
    },
    dotActive: {
      width: 24,
      backgroundColor: c.primary,
    },
  });
}
