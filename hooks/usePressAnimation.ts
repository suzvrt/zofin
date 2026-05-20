import { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { PRESS, SPRING, TIMING } from '@/constants/animation';

type PressVariant = 'default' | 'card';

export function usePressAnimation(variant: PressVariant = 'default') {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const targetScale = variant === 'card' ? PRESS.cardScale : PRESS.scale;
  const targetOpacity = variant === 'card' ? PRESS.cardOpacity : PRESS.opacity;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  function onPressIn() {
    scale.value = withSpring(targetScale, SPRING.press);
    opacity.value = withTiming(targetOpacity, TIMING.fast);
  }

  function onPressOut() {
    scale.value = withSpring(1, SPRING.snappy);
    opacity.value = withTiming(1, TIMING.fast);
  }

  return { animatedStyle, onPressIn, onPressOut };
}
