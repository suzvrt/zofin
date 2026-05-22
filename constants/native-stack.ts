import { Platform } from 'react-native';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

import { colors, font } from '@/constants/theme';

/** Shared native header chrome (slides with the screen). */
export const nativeStackHeaderOptions: NativeStackNavigationOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
  headerTitleStyle: {
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '600',
  },
  headerShadowVisible: false,
  headerBackTitle: '',
  headerBackButtonDisplayMode: 'minimal',
};

/**
 * Default push screens: platform-native horizontal transition + edge swipe-back.
 * Uses @react-navigation/native-stack (Expo Router Stack) — no JS-driven transitions.
 */
export const nativeStackPushOptions: NativeStackNavigationOptions = {
  ...nativeStackHeaderOptions,
  headerShown: true,
  gestureEnabled: true,
  fullScreenGestureEnabled: false,
  fullScreenGestureShadowEnabled: true,
  animationTypeForReplace: 'push',
  // Keep false so swipe-back / pop keeps the exiting screen painted (freezeOnBlur blanks it mid-transition).
  freezeOnBlur: false,
  contentStyle: { backgroundColor: colors.background },
  ...(Platform.OS === 'android' && {
    animation: 'slide_from_right',
  }),
};

/** Tab shell inside the root stack — no stack header. */
export const nativeStackTabsOptions: NativeStackNavigationOptions = {
  headerShown: false,
};

/** Full-screen modals (vertical). Bottom sheets stay in AppBottomSheet. */
export const nativeStackModalOptions: NativeStackNavigationOptions = {
  ...nativeStackHeaderOptions,
  presentation: 'modal',
  gestureEnabled: true,
  gestureDirection: 'vertical',
  ...(Platform.OS === 'android' && {
    animation: 'slide_from_bottom',
  }),
};
