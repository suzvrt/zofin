import React, { useEffect, useMemo } from 'react';
import { InteractionManager, View } from 'react-native';
import { ThemeProvider } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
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
import { getJsStackPushOptions, jsStackTabsOptions } from '@/constants/js-stack';
import { GroupedListStylesProvider } from '@/providers/GroupedListStylesProvider';
import { AppStack } from '@/components/navigation/AppStack';
import { AnimatedSplash } from '@/components/splash/AnimatedSplash';
import { AppLockGate } from '@/components/app-lock/AppLockGate';
import { OnboardingGate } from '@/components/onboarding/OnboardingGate';
import { AppLockProvider } from '@/providers/AppLockProvider';
import { AppThemeProvider, useAppTheme } from '@/providers/AppThemeProvider';
import { ConfirmDialogProvider } from '@/providers/ConfirmDialogProvider';
import { InterfaceSettingsProvider } from '@/providers/InterfaceSettingsProvider';
import { isLocalNotificationsAvailable } from '@/notification-services/notification-capability';
import { ensureNotificationPermissions } from '@/notification-services/notification-service';
import { syncPayables } from '@/services/payable-sync';
import { ensureWealthHistoryInitialized } from '@/services/wealth';

if (__DEV__) {
  const { clearOnboardingCompleted } = require('@/services/onboarding-settings');
  clearOnboardingCompleted();
}

seedDefaultCategories();

// Mantém a splash nativa visível até o bootstrap terminar (ver AnimatedSplash + app-bootstrap).
// Chamado em escopo de módulo conforme doc oficial (evita esconder cedo demais).
void SplashScreen.preventAutoHideAsync();
// `fade` é suportado apenas no iOS no SDK 54; no Android a saída suave vem do AnimatedSplash.
SplashScreen.setOptions({ duration: 300, fade: true });

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutBody() {
  const { theme, resolvedScheme } = useAppTheme();
  const colors = theme.colors;
  const navigationTheme = buildAppNavigationTheme(colors, resolvedScheme);
  const stackScreenOptions = useMemo(
    () => getJsStackPushOptions(colors),
    [colors.background, colors.text, colors.border]
  );

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  useEffect(() => {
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
                <GroupedListStylesProvider>
                <View style={{ flex: 1, backgroundColor: colors.background }}>
                  <AppStack
                    detachInactiveScreens={false}
                    screenOptions={stackScreenOptions}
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
                    <AppStack.Screen
                      name="purchase-simulator"
                      options={{ title: 'Simular compra' }}
                    />
                  </AppStack>
                </View>
                <StatusBar style={resolvedScheme === 'light' ? 'dark' : 'light'} />
                </GroupedListStylesProvider>
              </InterfaceSettingsProvider>
            </ConfirmDialogProvider>
            <AppLockGate />
            <OnboardingGate />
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
      <AnimatedSplash />
    </AppThemeProvider>
  );
}
