import React from 'react';
import { Pressable, View } from 'react-native';

import { useGroupedListStyles } from '@/providers/GroupedListStylesProvider';

type Props = {
  children: React.ReactNode;
  isFirst?: boolean;
  variant?: 'default' | 'menu';
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityRole?: 'button' | 'none';
  accessibilityHint?: string;
};

export function GroupedListItem({
  children,
  isFirst = false,
  variant = 'default',
  onPress,
  onLongPress,
  accessibilityRole,
  accessibilityHint,
}: Props) {
  const groupedListStyles = useGroupedListStyles();
  const wrapStyle = [
    variant === 'menu' ? groupedListStyles.menuItemWrap : groupedListStyles.itemWrap,
    !isFirst && groupedListStyles.itemBorder,
  ];

  if (onPress || onLongPress) {
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [
          ...wrapStyle,
          pressed && groupedListStyles.pressed,
        ]}
        accessibilityRole={accessibilityRole ?? (onPress ? 'button' : undefined)}
        accessibilityHint={accessibilityHint}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={wrapStyle}>{children}</View>;
}
