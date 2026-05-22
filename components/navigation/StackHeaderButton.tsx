import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, spacing } from '@/constants/theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

type Props = PressableProps & {
  icon: IconName;
  iconColor?: string;
  iconSize?: number;
  /** Inset for custom header actions (JS stack does not add native side padding). */
  edge?: 'leading' | 'trailing';
};

const headerSideInset = Platform.select({
  ios: spacing.md,
  android: spacing.md,
  default: spacing.md,
});

/** Header action with platform-consistent side inset. */
export function StackHeaderButton({
  icon,
  iconColor = colors.primary,
  iconSize = 24,
  hitSlop = 8,
  edge,
  style,
  ...pressable
}: Props) {
  const edgeStyle: StyleProp<ViewStyle> =
    edge === 'leading'
      ? styles.leading
      : edge === 'trailing'
        ? styles.trailing
        : undefined;

  return (
    <Pressable hitSlop={hitSlop} style={[edgeStyle, style]} {...pressable}>
      <MaterialIcons name={icon} size={iconSize} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  leading: {
    paddingLeft: headerSideInset,
    paddingRight: spacing.sm,
    justifyContent: 'center',
  },
  trailing: {
    paddingRight: headerSideInset,
    paddingLeft: spacing.sm,
    justifyContent: 'center',
  },
});
