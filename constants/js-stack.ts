import { Platform } from 'react-native';
import {
  TransitionPresets,
  type StackNavigationOptions,
} from '@react-navigation/stack';

import type { ThemeColors } from '@/constants/theme';
import { font } from '@/constants/theme';

export function getJsStackPushOptions(colors: ThemeColors): StackNavigationOptions {
  const stackHeaderOptions: StackNavigationOptions = {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: {
      color: colors.text,
      fontSize: font.lg,
      fontWeight: '600',
    },
    headerBackTitle: '',
    headerBackButtonDisplayMode: 'minimal',
  };

  return {
    ...stackHeaderOptions,
    ...TransitionPresets.SlideFromRightIOS,
    headerShown: true,
    gestureEnabled: true,
    gestureDirection: 'horizontal',
    cardOverlayEnabled: Platform.OS === 'android',
    cardStyle: { backgroundColor: colors.background },
  };
}

export const jsStackTabsOptions: StackNavigationOptions = {
  headerShown: false,
};
