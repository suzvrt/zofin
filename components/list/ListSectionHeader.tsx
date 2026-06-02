import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useGroupedListStyles } from '@/providers/GroupedListStylesProvider';

type Props = {
  title: string;
  count?: number;
  /**
   * Tighter top margin when the header sits right after content in the same
   * block (e.g. Pendentes after the cycle summary card).
   */
  nested?: boolean;
  /** No top margin — first section after a tab screen header. */
  omitTopMargin?: boolean;
};

export function ListSectionHeader({ title, count, nested, omitTopMargin }: Props) {
  const groupedListStyles = useGroupedListStyles();
  return (
    <View
      style={[
        groupedListStyles.sectionHeader,
        omitTopMargin ? styles.omitTopMargin : nested ? styles.nested : styles.default,
      ]}
    >
      <Text style={groupedListStyles.sectionTitle}>{title}</Text>
      {count != null ? (
        <Text style={groupedListStyles.sectionCount}>{count}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  default: {
    marginTop: spacing.sm,
  },
  nested: {
    marginTop: spacing.xs,
  },
  omitTopMargin: {
    marginTop: 0,
  },
});
