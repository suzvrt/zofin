import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, radius } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';

type Props = {
  onPress: () => void;
};

export function FAB({ onPress }: Props) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  function handlePress() {
    haptic.medium();
    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}
    >
      <Animated.View style={[styles.fab, animatedStyle]}>
        <MaterialIcons name="add" size={28} color="#000" />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});
