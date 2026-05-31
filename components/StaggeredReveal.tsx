import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { SCREEN_STAGGER } from '@/constants/screen-transition';

type Props = {
  index: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function StaggeredReveal({ index, children, style }: Props) {
  return (
    <Animated.View
      entering={FadeInDown.duration(SCREEN_STAGGER.durationMs).delay(
        SCREEN_STAGGER.initialDelayMs + index * SCREEN_STAGGER.stepMs
      )}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Agrupa filhos com índice automático — use `key` no wrapper para re-disparar. */
export function StaggeredGroup({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const items = React.Children.toArray(children);
  return (
    <Animated.View style={[styles.group, style]}>
      {items.map((child, index) => (
        <StaggeredReveal key={index} index={index}>
          {child}
        </StaggeredReveal>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 0,
  },
});
