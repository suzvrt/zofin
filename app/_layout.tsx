import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/database';
import { seedDefaultCategories } from '@/services/category-services';

seedDefaultCategories();
import { AppNavigationTheme } from '@/constants/navigationTheme';
import { colors } from '@/constants/theme';
import { ConfirmDialogProvider } from '@/providers/ConfirmDialogProvider';
import { isLocalNotificationsAvailable } from '@/notification-services/notification-capability';
import { ensureNotificationPermissions } from '@/notification-services/notification-service';
import { syncPayables } from '@/services/payable-sync';

const STACK_SCREEN_OPTIONS = {
  contentStyle: { backgroundColor: colors.background },
  headerShown: false,
  ...(Platform.OS === 'ios' && {
    animation: 'simple_push' as const,
    animationDuration: 250,
    fullScreenGestureEnabled: true,
  }),
};

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
    void (async () => {
      await syncPayables();
      if (isLocalNotificationsAvailable()) {
        await ensureNotificationPermissions();
      }
    })();
  }, []);

  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: colors.background }}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
        <ThemeProvider value={AppNavigationTheme}>
          <ConfirmDialogProvider>
          <Stack screenOptions={STACK_SCREEN_OPTIONS}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="card/[id]"
              options={
                Platform.OS === 'android'
                  ? { animation: 'slide_from_right' }
                  : undefined
              }
            />
            <Stack.Screen
              name="budget"
              options={
                Platform.OS === 'android'
                  ? { animation: 'slide_from_right' }
                  : undefined
              }
            />
            <Stack.Screen
              name="analytics"
              options={
                Platform.OS === 'android'
                  ? { animation: 'slide_from_right' }
                  : undefined
              }
            />
          </Stack>
          <StatusBar style="light" />
          </ConfirmDialogProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
