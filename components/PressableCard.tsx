import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/hooks/usePressAnimation';

type PressVariant = 'default' | 'card';

type Props = Omit<PressableProps, 'style'> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `card` = list rows (Pagamentos, Cartões). Default: `card`. */
  pressVariant?: PressVariant;
  /** Set false to skip scale/opacity feedback (rare). */
  pressFeedback?: boolean;
};

/**
 * Pressable wrapper with the same scale/opacity feedback as Pagamentos and Cartões.
 * Use for list cards with tap and/or long-press actions.
 */
export function PressableCard({
  children,
  style,
  pressVariant = 'card',
  pressFeedback = true,
  onPressIn,
  onPressOut,
  ...pressable
}: Props) {
  const { animatedStyle, onPressIn: animateIn, onPressOut: animateOut } =
    usePressAnimation(pressVariant);

  if (!pressFeedback) {
    return (
      <Pressable style={style} onPressIn={onPressIn} onPressOut={onPressOut} {...pressable}>
        {children}
      </Pressable>
    );
  }

  return (
    <Pressable
      style={style}
      onPressIn={(event) => {
        animateIn();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateOut();
        onPressOut?.(event);
      }}
      {...pressable}
    >
      <Animated.View style={animatedStyle}>{children}</Animated.View>
    </Pressable>
  );
}
