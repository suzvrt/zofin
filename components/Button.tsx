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

  const flatStyle = StyleSheet.flatten(style);
  const fillsRow = flatStyle?.flex === 1;
  const stretchesWidth =
    fillsRow ||
    flatStyle?.alignSelf === 'stretch' ||
    flatStyle?.width === '100%';

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled || loading}
      style={[
        fillsRow && styles.fill,
        stretchesWidth && !fillsRow && styles.stretch,
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.base,
          styles[variant],
          stretchesWidth && styles.fillInner,
          (disabled || loading) && styles.disabled,
          animatedStyle,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            color={
              variant === 'ghost'
                ? colors.primary
                : variant === 'danger'
                  ? colors.inkOnDanger
                  : colors.inkOnPrimary
            }
            size="small"
          />
        ) : (
          <Text
            style={[styles.label, styles[`${variant}Label` as keyof typeof styles]]}
            numberOfLines={1}
          >
            {label}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    minWidth: 0,
  },
  stretch: {
    alignSelf: 'stretch',
  },
  fillInner: {
    width: '100%',
  },
  base: {
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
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
    color: colors.inkOnPrimary,
  },
  ghostLabel: {
    color: colors.text,
  },
  dangerLabel: {
    color: colors.inkOnDanger,
  },
});
