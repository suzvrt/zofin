import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useGroupedListStyles } from '@/providers/GroupedListStylesProvider';

type Props = {
  label: string;
  lineColor: string;
  /** First date group after list header — slightly less top margin. */
  first?: boolean;
};

export function TransactionDateSeparator({ label, lineColor, first }: Props) {
  const groupedListStyles = useGroupedListStyles();
  return (
    <View style={[styles.root, first ? styles.first : styles.default]}>
      <Text style={[groupedListStyles.sectionTitle, styles.label]}>{label}</Text>
      <View style={[styles.line, { backgroundColor: lineColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  default: {
    marginTop: spacing.sm,
  },
  first: {
    marginTop: spacing.xs,
  },
  label: {
    textTransform: 'none',
    letterSpacing: 0,
    flexShrink: 0,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    minWidth: 24,
  },
});
