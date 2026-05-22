import { Easing } from 'react-native';
import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';

import { colors } from '@/constants/theme';

/** Subtle fade + scale when switching sibling tab screens (not stack push). */
export function forFadeScale({ current }: Parameters<NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']>>[0]) {
  return {
    sceneStyle: {
      opacity: current.progress.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [0.95, 1, 0.95],
      }),
      transform: [
        {
          scale: current.progress.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [0.98, 1, 0.98],
          }),
        },
      ],
    },
  };
}

export const tabScreenTransitionOptions: BottomTabNavigationOptions = {
  animation: 'fade',
  transitionSpec: {
    animation: 'timing',
    config: {
      duration: 180,
      easing: Easing.out(Easing.quad),
    },
  },
  sceneStyleInterpolator: forFadeScale,
  sceneStyle: { backgroundColor: colors.background },
  lazy: true,
  freezeOnBlur: false,
};
