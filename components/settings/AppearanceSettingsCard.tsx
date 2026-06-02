import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import {
  ACCENT_LABELS,
  APPEARANCE_LABELS,
  type AccentId,
  type AppearancePreference,
  type ThemeColors,
} from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useAppTheme } from '@/providers/AppThemeProvider';
import { useThemedStyles } from '@/utils/themed-styles';

const APPEARANCE_OPTIONS: AppearancePreference[] = ['light', 'dark', 'system'];
const ACCENT_OPTIONS: AccentId[] = ['teal', 'blue', 'amber'];

const ACCENT_PREVIEW: Record<AccentId, string> = {
  teal: '#0EFFEE',
  blue: '#4DA3FF',
  amber: '#F5B84C',
};

type Props = {
  disabled?: boolean;
};

export function AppearanceSettingsCard({ disabled = false }: Props) {
  const { appearance, accent, setAppearance, setAccent } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.optionTitle}>Modo de aparência</Text>
      <Text style={styles.optionHint}>
        Claro, escuro ou acompanhar o tema do sistema
      </Text>
      <View style={styles.segmentRow}>
        {APPEARANCE_OPTIONS.map((option) => {
          const selected = appearance === option;
          return (
            <Pressable
              key={option}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={APPEARANCE_LABELS[option]}
              onPress={() => setAppearance(option)}
              style={[styles.segment, selected && styles.segmentActive]}
            >
              <Text
                style={[styles.segmentText, selected && styles.segmentTextActive]}
              >
                {APPEARANCE_LABELS[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.optionTitle, styles.accentTitle]}>Cor de destaque</Text>
      <View style={styles.accentRow}>
        {ACCENT_OPTIONS.map((id) => {
          const selected = accent === id;
          return (
            <Pressable
              key={id}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={ACCENT_LABELS[id]}
              onPress={() => setAccent(id)}
              style={styles.accentOption}
            >
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: ACCENT_PREVIEW[id] },
                  selected && styles.swatchSelected,
                ]}
              />
              <Text
                style={[styles.accentLabel, selected && styles.accentLabelSelected]}
              >
                {ACCENT_LABELS[id]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SurfaceCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      padding: spacing.md,
      gap: spacing.sm,
    },
    optionTitle: {
      color: c.text,
      fontSize: font.md,
      fontWeight: '600',
    },
    optionHint: {
      color: c.textSubtle,
      fontSize: font.sm,
      lineHeight: 18,
    },
    segmentRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    segment: {
      flex: 1,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      alignItems: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      minHeight: 44,
      justifyContent: 'center',
    },
    segmentActive: {
      backgroundColor: c.primaryMuted,
      borderColor: c.primary,
    },
    segmentText: {
      color: c.textMuted,
      fontSize: font.sm,
      fontWeight: '600',
    },
    segmentTextActive: {
      color: c.primary,
    },
    accentTitle: {
      marginTop: spacing.sm,
    },
    accentRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.xs,
    },
    accentOption: {
      alignItems: 'center',
      gap: spacing.xs,
      minWidth: 72,
    },
    swatch: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    swatchSelected: {
      borderColor: c.primary,
    },
    accentLabel: {
      color: c.textSubtle,
      fontSize: font.sm,
      fontWeight: '500',
    },
    accentLabelSelected: {
      color: c.text,
      fontWeight: '600',
    },
  });
}
