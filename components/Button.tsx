import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { colors, font, radius, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';

type Variant = 'primary' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  style?: ViewStyle;
  disabled?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  style,
  disabled = false,
}: Props) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  function handlePress() {
    haptic.light();
    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled || loading}
    >
      <Animated.View
        style={[
          styles.base,
          styles[variant],
          (disabled || loading) && styles.disabled,
          animatedStyle,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            color={variant === 'ghost' ? colors.primary : '#000'}
            size="small"
          />
        ) : (
          <Text style={[styles.label, styles[`${variant}Label` as keyof typeof styles]]}>
            {label}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.expense,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    fontSize: font.md,
    fontWeight: '600',
  },
  primaryLabel: {
    color: '#000',
  },
  ghostLabel: {
    color: colors.textMuted,
  },
  dangerLabel: {
    color: '#fff',
  },
});
