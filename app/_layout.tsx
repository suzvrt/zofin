import React, { useEffect } from 'react';
import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';

import '@/database';
import { seedDefaultCategories } from '@/services/category-services';

seedDefaultCategories();
import { AppNavigationTheme } from '@/constants/navigationTheme';
import { nativeStackPushOptions, nativeStackTabsOptions } from '@/constants/native-stack';
import { colors } from '@/constants/theme';
import { AppLockGate } from '@/components/app-lock/AppLockGate';
import { AppLockProvider } from '@/providers/AppLockProvider';
import { ConfirmDialogProvider } from '@/providers/ConfirmDialogProvider';
import { InterfaceSettingsProvider } from '@/providers/InterfaceSettingsProvider';
import { isLocalNotificationsAvailable } from '@/notification-services/notification-capability';
import { ensureNotificationPermissions } from '@/notification-services/notification-service';
import { syncPayables } from '@/services/payable-sync';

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
    <SafeAreaProvider
      style={{ flex: 1, backgroundColor: colors.background }}
      initialMetrics={initialWindowMetrics}
    >
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
        <ThemeProvider value={AppNavigationTheme}>
          <AppLockProvider>
            <ConfirmDialogProvider>
              <InterfaceSettingsProvider>
                <Stack screenOptions={nativeStackPushOptions}>
                  <Stack.Screen name="(tabs)" options={nativeStackTabsOptions} />
                </Stack>
                <StatusBar style="light" />
              </InterfaceSettingsProvider>
            </ConfirmDialogProvider>
            <AppLockGate />
          </AppLockProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
