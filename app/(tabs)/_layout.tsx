import React, { useEffect, useRef } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TabBarQuickEntryButton,
  TabQuickEntryProvider,
} from '@/components/navigation/TabQuickEntry';
import { tabScreenTransitionOptions } from '@/constants/tab-transition';
import { font, spacing } from '@/constants/theme';
import { SPRING, TIMING } from '@/constants/animation';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { useAppTheme } from '@/providers/AppThemeProvider';
import { haptic } from '@/utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TAB_SLOT_COUNT = 5;

type IconName = keyof typeof MaterialIcons.glyphMap;

const TAB_CONFIG: Record<string, { icon: IconName; label: string }> = {
  index: { icon: 'home', label: 'Plano' },
  bills: { icon: 'payments', label: 'Compromissos' },
  wallet: { icon: 'account-balance-wallet', label: 'Carteira' },
  more: { icon: 'more-horiz', label: 'Mais' },
};

function AnimatedTabBar({ state, navigation }: BottomTabBarProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const insets = useSafeAreaInsets();
  const visibleRoutes = state.routes.filter((route) => TAB_CONFIG[route.name]);
  const slotWidth = SCREEN_WIDTH / TAB_SLOT_COUNT;

  const focusedRoute = state.routes[state.index];
  const visibleIndex = visibleRoutes.findIndex(
    (r) => r.key === focusedRoute?.key
  );
  const lastVisibleIndex = useRef(visibleIndex >= 0 ? visibleIndex : 0);

  const indicatorSlot =
    visibleIndex < 0
      ? lastVisibleIndex.current < 2
        ? lastVisibleIndex.current
        : lastVisibleIndex.current + 1
      : visibleIndex < 2
        ? visibleIndex
        : visibleIndex + 1;

  const indicatorX = useSharedValue(indicatorSlot * slotWidth);

  useEffect(() => {
    if (visibleIndex >= 0) {
      lastVisibleIndex.current = visibleIndex;
      const slot = visibleIndex < 2 ? visibleIndex : visibleIndex + 1;
      indicatorX.value = withSpring(slot * slotWidth, SPRING.indicator);
    }
  }, [visibleIndex, slotWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View
      style={[
        styles.tabBar,
        {
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
      ]}
    >
      {/* Sliding indicator — thin top-edge line */}
      <Animated.View
        style={[
          styles.indicator,
          { width: slotWidth, backgroundColor: colors.primary },
          indicatorStyle,
        ]}
      />

      {visibleRoutes.map((route, visibleIdx) => {
        const routeIndex = state.routes.findIndex((r) => r.key === route.key);
        const isFocused = state.index === routeIndex;
        const config = TAB_CONFIG[route.name];
        if (!config) return null;

        function handlePress() {
          if (!isFocused) {
            haptic.select();
            navigation.navigate(route.name);
          }
        }

        return (
          <React.Fragment key={route.key}>
            {visibleIdx === 2 ? <TabBarQuickEntryButton /> : null}
            <AnimatedTabButton
              icon={config.icon}
              label={config.label}
              isFocused={isFocused}
              onPress={handlePress}
            />
          </React.Fragment>
        );
      })}
    </View>
  );
}

type TabButtonProps = {
  icon: IconName;
  label: string;
  isFocused: boolean;
  onPress: () => void;
};

function AnimatedTabButton({ icon, label, isFocused, onPress }: TabButtonProps) {
  const {
    theme: { colors },
  } = useAppTheme();
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();
  const iconColor = useSharedValue(isFocused ? 1 : 0);
  const labelOpacity = useSharedValue(isFocused ? 1 : 0.5);

  useEffect(() => {
    iconColor.value = withTiming(isFocused ? 1 : 0, TIMING.fast);
    labelOpacity.value = withTiming(isFocused ? 1 : 0.5, TIMING.fast);
  }, [isFocused]);

  const iconContainerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      iconColor.value,
      [0, 1],
      ['transparent', colors.primaryMuted]
    ),
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
  }));

  const iconColor_computed = isFocused ? colors.primary : colors.textSubtle;

  return (
    <Pressable
      style={styles.tabButton}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
    >
      <Animated.View style={[styles.tabButtonContent, animatedStyle]}>
        <Animated.View style={[styles.iconContainer, iconContainerStyle]}>
          <MaterialIcons name={icon} size={22} color={iconColor_computed} />
        </Animated.View>
        <Animated.Text
          style={[
            styles.tabLabel,
            { color: iconColor_computed },
            labelStyle,
          ]}
        >
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

export default function TabLayout() {
  return (
    <TabQuickEntryProvider>
      <Tabs
        tabBar={(props) => <AnimatedTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          ...tabScreenTransitionOptions,
        }}
      >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="bills" />
      <Tabs.Screen name="wallet" />
      <Tabs.Screen name="more" />
      <Tabs.Screen name="accounts" options={{ href: null }} />
      <Tabs.Screen name="cards" options={{ href: null }} />
      <Tabs.Screen name="investments" options={{ href: null }} />
      </Tabs>
    </TabQuickEntryProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 2,
    borderRadius: 1,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  tabButtonContent: {
    alignItems: 'center',
    gap: 3,
  },
  iconContainer: {
    width: 36,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: font.sm - 1,
    fontWeight: '500',
  },
});
