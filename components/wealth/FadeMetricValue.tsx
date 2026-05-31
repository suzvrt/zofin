import React, { useEffect } from 'react';
import { StyleSheet, Text, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  text: string;
  animationKey: number;
  style?: TextStyle;
  color?: string;
};

export function FadeMetricValue({ text, animationKey, style, color }: Props) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: 220 });
  }, [animationKey, text, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.Text
      style={[styles.value, style, color ? { color } : null, animatedStyle]}
    >
      {text}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  value: {
    fontSize: 16,
    fontWeight: '700',
  },
});
