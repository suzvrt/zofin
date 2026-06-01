import React, { useEffect } from 'react';
import { InteractionManager, View } from 'react-native';
import { ThemeProvider } from '@react-navigation/native';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';

import '@/database';
import { seedDefaultCategories } from '@/services/category-services';
import { buildAppNavigationTheme } from '@/constants/navigationTheme';
import { jsStackPushOptions, jsStackTabsOptions } from '@/constants/js-stack';
import { AppStack } from '@/components/navigation/AppStack';
import { AppLockGate } from '@/components/app-lock/AppLockGate';
import { AppLockProvider } from '@/providers/AppLockProvider';
import { AppThemeProvider, useAppTheme } from '@/providers/AppThemeProvider';
import { ConfirmDialogProvider } from '@/providers/ConfirmDialogProvider';
import { InterfaceSettingsProvider } from '@/providers/InterfaceSettingsProvider';
import { isLocalNotificationsAvailable } from '@/notification-services/notification-capability';
import { ensureNotificationPermissions } from '@/notification-services/notification-service';
import { syncPayables } from '@/services/payable-sync';
import { ensureWealthHistoryInitialized } from '@/services/wealth';

seedDefaultCategories();

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutBody() {
  const { theme } = useAppTheme();
  const { colors } = theme;
  const navigationTheme = buildAppNavigationTheme(colors);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
    void (async () => {
      InteractionManager.runAfterInteractions(() => {
        ensureWealthHistoryInitialized();
      });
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
        <ThemeProvider value={navigationTheme}>
          <AppLockProvider>
            <ConfirmDialogProvider>
              <InterfaceSettingsProvider>
                <View style={{ flex: 1, backgroundColor: colors.background }}>
                  <AppStack
                    detachInactiveScreens={false}
                    screenOptions={jsStackPushOptions}
                  >
                    <AppStack.Screen name="(tabs)" options={jsStackTabsOptions} />
                    <AppStack.Screen
                      name="financial-pending"
                      options={{ title: 'Pendências' }}
                    />
                    <AppStack.Screen
                      name="investment/[id]"
                      options={{ title: 'Investimento' }}
                    />
                    <AppStack.Screen
                      name="account/[id]"
                      options={{ title: 'Conta' }}
                    />
                    <AppStack.Screen
                      name="transaction/[id]"
                      options={{ title: 'Transação' }}
                    />
                    <AppStack.Screen
                      name="history"
                      options={{ title: 'Histórico' }}
                    />
                  </AppStack>
                </View>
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

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <RootLayoutBody />
    </AppThemeProvider>
  );
}
