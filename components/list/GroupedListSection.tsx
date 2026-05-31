import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { groupedListStyles } from '@/components/list/grouped-list-styles';
import { spacing } from '@/constants/theme';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Top margin when the section is not inside a parent block with gap (e.g. cycle summary). */
  standalone?: boolean;
  /** Extra space between the header and the card (history date groups). */
  loose?: boolean;
};

/** Header + grouped card block with uniform vertical rhythm. */
export function GroupedListSection({
  children,
  style,
  standalone = false,
  loose = false,
}: Props) {
  return (
    <View
      style={[
        groupedListStyles.sectionBlock,
        standalone && styles.standalone,
        loose && styles.loose,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  standalone: {
    marginTop: spacing.sm,
  },
  loose: {
    gap: spacing.md,
  },
});
