import { Platform } from 'react-native';
import {
  TransitionPresets,
  type StackNavigationOptions,
} from '@react-navigation/stack';

import { colors, font } from '@/constants/theme';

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

/**
 * JS stack (not native-stack): keeps the exiting screen painted during pop/swipe-back.
 * Native stack + New Architecture on Android unmounts children before the transition ends.
 */
export const jsStackPushOptions: StackNavigationOptions = {
  ...stackHeaderOptions,
  ...TransitionPresets.SlideFromRightIOS,
  headerShown: true,
  gestureEnabled: true,
  gestureDirection: 'horizontal',
  cardOverlayEnabled: Platform.OS === 'android',
  cardStyle: { backgroundColor: colors.background },
};

export const jsStackTabsOptions: StackNavigationOptions = {
  headerShown: false,
};
