import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  LEADING_ICON_SIZE,
  TRAILING_ICON_SIZE,
} from '@/components/list/grouped-list-styles';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useGroupedListStyles } from '@/providers/GroupedListStylesProvider';

export type GroupedListRowProps = {
  title: string;
  meta?: string;
  subtitle?: string;
  amount?: string;
  amountColor?: string;
  showLeadingIcon: boolean;
  leadingIcon?: React.ReactNode;
  interactive: boolean;
  trailing?: React.ReactNode;
  titleStyle?: object;
  amountStyle?: object;
  subtitleStyle?: object;
};

export function GroupedListRow({
  title,
  meta,
  subtitle,
  amount,
  amountColor,
  showLeadingIcon,
  leadingIcon,
  interactive,
  trailing,
  titleStyle,
  amountStyle,
  subtitleStyle,
}: GroupedListRowProps) {
  const { colors } = useTheme();
  const groupedListStyles = useGroupedListStyles();
  const showChevron = interactive;
  const showTrailingAccessory = trailing != null;

  return (
    <View style={groupedListStyles.row}>
      {showLeadingIcon ? (
        <View style={groupedListStyles.leadingSlot}>
          {leadingIcon ?? null}
        </View>
      ) : null}

      <View style={groupedListStyles.info}>
        <Text style={[groupedListStyles.title, titleStyle]} numberOfLines={1}>
          {title}
        </Text>
        {meta ? (
          <Text style={groupedListStyles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={[groupedListStyles.subtitle, subtitleStyle]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.right}>
        {amount ? (
          <Text
            style={[
              groupedListStyles.amount,
              amountColor ? { color: amountColor } : null,
              amountStyle,
            ]}
            numberOfLines={1}
          >
            {amount}
          </Text>
        ) : null}

        {showTrailingAccessory ? (
          <View style={styles.trailingAccessory}>{trailing}</View>
        ) : null}

        {showChevron ? (
          <MaterialIcons
            name="chevron-right"
            size={TRAILING_ICON_SIZE}
            color={colors.textSubtle}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
  trailingAccessory: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
