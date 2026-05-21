import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { formOpacityEnter, formOpacityExit } from '@/components/form/animated-form-transitions';
import type { TransactionFormSlotKey } from '@/components/form/transaction-form-slot';

type Props = {
  slotKey: TransactionFormSlotKey | null;
  render: (key: TransactionFormSlotKey) => React.ReactNode;
};

/**
 * One layout region for exclusive mode blocks (Gasto / Receita / Transferir).
 * On key change: fades out → swaps content → fades in (no stacked overlap).
 */
export function AnimatedFormModeSlot({ slotKey, render }: Props) {
  const [activeKey, setActiveKey] = useState(slotKey);
  const opacity = useSharedValue(slotKey ? 1 : 0);

  const applySlotKey = useCallback(
    (next: TransactionFormSlotKey | null) => {
      setActiveKey(next);
      if (next == null) {
        opacity.value = 0;
        return;
      }
      opacity.value = 0;
      opacity.value = withTiming(1, formOpacityEnter);
    },
    [opacity]
  );

  useEffect(() => {
    if (slotKey === activeKey) return;

    if (activeKey == null) {
      setActiveKey(slotKey);
      if (slotKey == null) return;
      opacity.value = 0;
      opacity.value = withTiming(1, formOpacityEnter);
      return;
    }

    opacity.value = withTiming(0, formOpacityExit, (finished) => {
      if (!finished) return;
      runOnJS(applySlotKey)(slotKey);
    });
  }, [slotKey, activeKey, opacity, applySlotKey]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (activeKey == null) return null;

  return (
    <Animated.View style={[styles.section, animatedStyle]}>{render(activeKey)}</Animated.View>
  );
}

const styles = StyleSheet.create({
  section: {
    overflow: 'hidden',
  },
});
