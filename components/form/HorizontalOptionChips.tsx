import React, { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { haptic } from '@/utils/haptics';

export type ChipOption<T extends string = string> = {
  key: T;
  label: string;
};

type Props<T extends string = string> = {
  options: ChipOption<T>[];
  selectedKey: T;
  onSelect: (key: T) => void;
  /** Cor do degradê nas bordas (= fundo do card pai). */
  edgeFadeColor?: string;
};

const FADE_WIDTH = 20;

export function HorizontalOptionChips<T extends string = string>({
  options,
  selectedKey,
  onSelect,
  edgeFadeColor,
}: Props<T>) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const fadeColor = edgeFadeColor ?? colors.card;

  const handleSelect = useCallback(
    (key: T) => {
      haptic.light();
      onSelect(key);
    },
    [onSelect]
  );

  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {options.map((option) => {
          const selected = option.key === selectedKey;
          return (
            <Pressable
              key={option.key}
              onPress={() => handleSelect(option.key)}
              style={[styles.chip, selected && styles.chipSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <LinearGradient
        colors={[fadeColor, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.fade, styles.fadeLeft]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', fadeColor]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.fade, styles.fadeRight]}
        pointerEvents="none"
      />
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    wrap: {
      position: 'relative',
      marginHorizontal: -spacing.xs,
    },
    scrollContent: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    chip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    chipSelected: {
      borderColor: c.primary,
      backgroundColor: c.primaryMuted,
    },
    chipLabel: {
      color: c.textMuted,
      fontSize: font.md,
      fontWeight: '500',
    },
    chipLabelSelected: {
      color: c.text,
      fontWeight: '700',
    },
    fade: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: FADE_WIDTH,
    },
    fadeLeft: { left: 0 },
    fadeRight: { right: 0 },
  });
}
