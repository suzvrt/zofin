import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import type { ThemeColors } from '@/constants/theme';
import { radius } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';

type Props = {
  onPress: () => void;
  /** Quando false, não aplica posição absoluta (uso dentro de um container posicionado). */
  floating?: boolean;
};

export function FAB({onPress, floating = true }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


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
      style={[styles.pressable, !floating && styles.pressableEmbedded]}
    >
      <Animated.View style={[styles.fab, animatedStyle]}>
        <MaterialIcons name="add" size={28} color={colors.inkOnPrimary} />
      </Animated.View>
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  pressable: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  pressableEmbedded: {
    position: 'relative',
    bottom: undefined,
    right: undefined,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});
}

