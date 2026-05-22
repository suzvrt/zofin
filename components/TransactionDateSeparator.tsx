import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, font, spacing } from '@/constants/theme';

type Props = {
  label: string;
  lineColor: string;
};

export function TransactionDateSeparator({ label, lineColor }: Props) {
  return (
    <View style={styles.root}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.line, { backgroundColor: lineColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  label: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    flexShrink: 0,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    minWidth: 24,
  },
});
