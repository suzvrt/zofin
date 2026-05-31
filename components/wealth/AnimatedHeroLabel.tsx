import React, { useEffect } from 'react';
import { StyleSheet, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  text: string;
  style?: TextStyle;
};

export function AnimatedHeroLabel({ text, style }: Props) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: 220 });
  }, [text, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[styles.label, style, animatedStyle]}>{text}</Animated.Text>
  );
}

const styles = StyleSheet.create({
  label: {},
});
