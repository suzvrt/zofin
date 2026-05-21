import React from 'react';
import { Pressable, type PressableProps } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors } from '@/constants/theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

type Props = PressableProps & {
  icon: IconName;
  iconColor?: string;
  iconSize?: number;
};

/** Header action aligned with native stack header hit area. */
export function StackHeaderButton({
  icon,
  iconColor = colors.primary,
  iconSize = 24,
  hitSlop = 8,
  ...pressable
}: Props) {
  return (
    <Pressable hitSlop={hitSlop} {...pressable}>
      <MaterialIcons name={icon} size={iconSize} color={iconColor} />
    </Pressable>
  );
}
