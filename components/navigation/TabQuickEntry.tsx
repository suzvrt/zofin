import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import {
  QuickTransactionSheet,
  type QuickEntryMode,
} from '@/components/QuickTransactionSheet';
import { glassVariants } from '@/constants/glass';
import type { ThemeColors } from '@/constants/theme';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { useAppTheme } from '@/providers/AppThemeProvider';
import { haptic } from '@/utils/haptics';

type TabQuickEntryContextValue = {
  open: () => void;
  registerOnCreated: (fn: () => void) => () => void;
};

const TabQuickEntryContext = createContext<TabQuickEntryContextValue | null>(
  null
);

function useTabQuickEntryContext() {
  const ctx = useContext(TabQuickEntryContext);
  if (!ctx) {
    throw new Error('TabQuickEntryProvider is required');
  }
  return ctx;
}

export function TabQuickEntryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<QuickEntryMode>('expense');
  const listenersRef = useRef(new Set<() => void>());

  const registerOnCreated = useCallback((fn: () => void) => {
    listenersRef.current.add(fn);
    return () => {
      listenersRef.current.delete(fn);
    };
  }, []);

  const open = useCallback(() => {
    setMode('expense');
    setVisible(true);
  }, []);

  const handleCreated = useCallback(() => {
    setVisible(false);
    listenersRef.current.forEach((fn) => fn());
  }, []);

  return (
    <TabQuickEntryContext.Provider value={{ open, registerOnCreated }}>
      {children}
      <QuickTransactionSheet
        visible={visible}
        initialMode={mode}
        onClose={() => setVisible(false)}
        onCreated={handleCreated}
      />
    </TabQuickEntryContext.Provider>
  );
}

/** Atualiza dados da aba após lançamento pelo botão central da tab bar. */
export function useTabQuickEntryOnCreated(fn: () => void) {
  const { registerOnCreated } = useTabQuickEntryContext();

  useEffect(() => registerOnCreated(fn), [fn, registerOnCreated]);
}

export function TabBarQuickEntryButton() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { open } = useTabQuickEntryContext();
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();
  const {
    theme: { gradients },
  } = useAppTheme();

  function handlePress() {
    haptic.medium();
    open();
  }

  return (
    <Pressable
      style={styles.centerSlot}
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel="Nova transação"
    >
      <Animated.View style={[styles.centerBtnShell, animatedStyle]}>
        <Animated.View style={styles.centerBtn}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" style={styles.centerBtnFill}>
          <Defs>
            <RadialGradient id="cornerTl" cx="0%" cy="0%" r="90%">
              <Stop offset="0%" stopColor={gradients.quickEntry[0]} stopOpacity="1" />
              <Stop offset="100%" stopColor={gradients.quickEntry[0]} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="cornerTr" cx="100%" cy="0%" r="90%">
              <Stop offset="0%" stopColor={gradients.quickEntry[1]} stopOpacity="1" />
              <Stop offset="100%" stopColor={gradients.quickEntry[1]} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="cornerBl" cx="0%" cy="100%" r="90%">
              <Stop offset="0%" stopColor={gradients.quickEntry[2]} stopOpacity="1" />
              <Stop offset="100%" stopColor={gradients.quickEntry[2]} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="cornerBr" cx="100%" cy="100%" r="90%">
              <Stop offset="0%" stopColor={gradients.quickEntry[3]} stopOpacity="1" />
              <Stop offset="100%" stopColor={gradients.quickEntry[3]} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#cornerTl)" />
          <Rect x="0" y="0" width="100" height="100" fill="url(#cornerTr)" />
          <Rect x="0" y="0" width="100" height="100" fill="url(#cornerBl)" />
          <Rect x="0" y="0" width="100" height="100" fill="url(#cornerBr)" />
        </Svg>
        <Animated.View style={styles.centerBtnIconWrap}>
          <MaterialIcons name="add" size={26} color={colors.white} />
        </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  centerBtnShell: {
    width: 44,
    height: 44,
    borderRadius: radius.xl,
    shadowColor: c.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.32,
    shadowRadius: 6,
    elevation: 6,
  },
  centerBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glassVariants.base.shimmer,
  },
  centerBtnFill: {
    ...StyleSheet.absoluteFillObject,
  },
  centerBtnIconWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
}


