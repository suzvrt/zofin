import React, { memo, useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { formOpacityEnter, formOpacityExit } from '@/components/form/animated-form-transitions';

type Props = {
  visible: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Fades in/out on the UI thread, then mounts/unmounts.
 * While exiting, layout space is kept until fade ends — no overlap with siblings.
 */
function AnimatedFormSectionComponent({ visible, children, style }: Props) {
  const [mounted, setMounted] = useState(visible);
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      opacity.value = 0;
      opacity.value = withTiming(1, formOpacityEnter);
      return;
    }

    opacity.value = withTiming(0, formOpacityExit, (finished) => {
      if (finished) runOnJS(setMounted)(false);
    });
  }, [visible, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!mounted) return null;

  return (
    <Animated.View style={[styles.section, style, animatedStyle]}>{children}</Animated.View>
  );
}

export const AnimatedFormSection = memo(AnimatedFormSectionComponent);

type LayoutProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Form column wrapper — plain View so ScrollView layout stays predictable. */
export function FormAnimatedLayout({ children, style }: LayoutProps) {
  return <View style={style}>{children}</View>;
}

const styles = StyleSheet.create({
  section: {
    overflow: 'hidden',
  },
});
