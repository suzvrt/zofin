import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  label?: string;
};

/** Shown below the applied-filters bar while a transaction list reload is in progress. */
export function TransactionListReloadIndicator({
  label = 'Atualizando lista…',
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row} accessibilityLiveRegion="polite" accessibilityRole="progressbar">
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={styles.label}>{label}</Text>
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
    paddingVertical: spacing.xs,
  },
  label: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
});
}

