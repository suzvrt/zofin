import { Easing } from 'react-native';
import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';

import { colors } from '@/constants/theme';

/**
 * Fade + subtle scale on the focused tab only.
 * Off-screen tabs must be fully transparent (opacity 0 at progress ±1), otherwise
 * skipping tabs (e.g. Plano → Carteira) flashes intermediate screens.
 */
export function forFadeScale({ current }: Parameters<NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']>>[0]) {
  const progress = current.progress;

  return {
    sceneStyle: {
      opacity: progress.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      }),
      transform: [
        {
          scale: progress.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [0.98, 1, 0.98],
            extrapolate: 'clamp',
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
