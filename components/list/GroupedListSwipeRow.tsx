import React from 'react';
import { Pressable, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';

import { haptic } from '@/utils/haptics';
import { useGroupedListStyles } from '@/providers/GroupedListStylesProvider';

type Props = {
  children: React.ReactNode;
  isFirst?: boolean;
  renderRightActions: () => React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityHint?: string;
};

/** Swipeable list row with opaque foreground so actions never bleed through content. */
export function GroupedListSwipeRow({
  children,
  isFirst = false,
  renderRightActions,
  onPress,
  onLongPress,
  accessibilityHint,
}: Props) {
  const groupedListStyles = useGroupedListStyles();
  const wrapStyle = [
    groupedListStyles.itemWrap,
    !isFirst && groupedListStyles.itemBorder,
  ];

  const foreground = (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => [
        groupedListStyles.swipeForeground,
        (onPress || onLongPress) && pressed && groupedListStyles.pressed,
      ]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={accessibilityHint}
    >
      {children}
    </Pressable>
  );

  return (
    <View style={wrapStyle}>
      <Swipeable
        renderRightActions={renderRightActions}
        overshootRight={false}
        friction={2}
        rightThreshold={40}
        onSwipeableOpen={() => haptic.light()}
      >
        {foreground}
      </Swipeable>
    </View>
  );
}
