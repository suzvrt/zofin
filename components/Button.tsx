import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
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

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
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
      backgroundColor: c.primary,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: c.border,
    },
    danger: {
      backgroundColor: c.expense,
    },
    disabled: {
      opacity: 0.4,
    },
    label: {
      fontSize: font.md,
      fontWeight: '600',
    },
    primaryLabel: {
      color: c.inkOnPrimary,
    },
    ghostLabel: {
      color: c.text,
    },
    dangerLabel: {
      color: c.inkOnDanger,
    },
  });
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  style,
  disabled = false,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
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
