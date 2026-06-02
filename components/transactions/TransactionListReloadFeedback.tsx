import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, font, spacing } from '@/constants/theme';

type Props = {
  label?: string;
};

/** Shown below the applied-filters bar while a transaction list reload is in progress. */
export function TransactionListReloadIndicator({
  label = 'Atualizando lista…',
}: Props) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite" accessibilityRole="progressbar">
      <ActivityIndicator size="small" color={colors.primary} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
});
