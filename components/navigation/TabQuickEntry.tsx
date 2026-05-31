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

import {
  QuickTransactionSheet,
  type QuickEntryMode,
} from '@/components/QuickTransactionSheet';
import { colors, radius, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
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
  const { open } = useTabQuickEntryContext();
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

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
      <Animated.View style={[styles.centerBtn, animatedStyle]}>
        <MaterialIcons name="add" size={26} color="#000" />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  centerBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
