import React, { useEffect } from 'react';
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

import { tabScreenTransitionOptions } from '@/constants/tab-transition';
import { colors, font, spacing } from '@/constants/theme';
import { SPRING, TIMING } from '@/constants/animation';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type IconName = keyof typeof MaterialIcons.glyphMap;

const TAB_CONFIG: Record<string, { icon: IconName; label: string }> = {
  index:        { icon: 'home',                    label: 'Home' },
  accounts:     { icon: 'account-balance-wallet',  label: 'Contas' },
  bills:        { icon: 'payments',                label: 'Pagamentos' },
  cards:        { icon: 'credit-card',             label: 'Cartões' },
  investments:  { icon: 'trending-up',             label: 'Invest.' },
  transactions: { icon: 'swap-vert',               label: 'Tx' },
};

function AnimatedTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const TAB_WIDTH = SCREEN_WIDTH / state.routes.length;
  const indicatorX = useSharedValue(state.index * TAB_WIDTH);

  useEffect(() => {
    indicatorX.value = withSpring(state.index * TAB_WIDTH, SPRING.indicator);
  }, [state.index]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {/* Sliding indicator — thin top-edge line */}
      <Animated.View style={[styles.indicator, { width: TAB_WIDTH }, indicatorStyle]} />

      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const config = TAB_CONFIG[route.name];
        if (!config) return null;

        function handlePress() {
          if (!isFocused) {
            haptic.select();
            navigation.navigate(route.name);
          }
        }

        return (
          <AnimatedTabButton
            key={route.key}
            icon={config.icon}
            label={config.label}
            isFocused={isFocused}
            onPress={handlePress}
          />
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
    <Tabs
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        ...tabScreenTransitionOptions,
      }}
    />
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 2,
    backgroundColor: colors.primary,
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
