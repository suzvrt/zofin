import React from 'react';
import { Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { MaterialIcons as MaterialIconsType } from '@expo/vector-icons';

import {
  groupedListStyles,
  MENU_LEADING_ICON_SIZE,
  TRAILING_ICON_SIZE,
} from '@/components/list/grouped-list-styles';
import { colors } from '@/constants/theme';

type Props = {
  icon: keyof typeof MaterialIconsType.glyphMap;
  title: string;
  subtitle?: string;
};

export function MenuListRow({ icon, title, subtitle }: Props) {
  return (
    <View style={groupedListStyles.menuRow}>
      <View style={groupedListStyles.menuLeadingTile}>
        <MaterialIcons name={icon} size={MENU_LEADING_ICON_SIZE} color={colors.primary} />
      </View>
      <View style={groupedListStyles.info}>
        <Text style={groupedListStyles.menuTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={groupedListStyles.menuSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <MaterialIcons
        name="chevron-right"
        size={TRAILING_ICON_SIZE}
        color={colors.textSubtle}
      />
    </View>
  );
}
