import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import {
  ACCENT_IDS,
  ACCENT_LABELS,
  ACCENT_PREVIEW,
  APPEARANCE_LABELS,
  type AppearancePreference,
  type ThemeColors,
} from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useAppTheme } from '@/providers/AppThemeProvider';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';
import { useThemedStyles } from '@/utils/themed-styles';

const APPEARANCE_OPTIONS: AppearancePreference[] = ['light', 'dark', 'system'];

type Props = {
  disabled?: boolean;
};

export function AppearanceSettingsCard({ disabled = false }: Props) {
  const { colors } = useTheme();
  const { appearance, accent, setAppearance, setAccent } = useAppTheme();
  const { glassEnabled, setGlassEnabled } = useGlassUi();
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
        {ACCENT_IDS.map((id) => {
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
                numberOfLines={1}
              >
                {ACCENT_LABELS[id]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.divider} />

      <View style={styles.switchRow}>
        <View style={styles.switchCopy}>
          <Text style={styles.optionTitle}>Glassmorphism</Text>
          <Text style={styles.optionHint}>
            Cartões semitransparentes nas telas principais do app
          </Text>
        </View>
        <Switch
          value={glassEnabled}
          onValueChange={setGlassEnabled}
          trackColor={{ false: colors.border, true: colors.primaryMuted }}
          thumbColor={glassEnabled ? colors.primary : colors.textSubtle}
          disabled={disabled}
        />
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
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    accentOption: {
      alignItems: 'center',
      gap: spacing.xs,
      width: '18%',
      minWidth: 56,
    },
    swatch: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    swatchSelected: {
      borderColor: c.primary,
    },
    accentLabel: {
      color: c.textSubtle,
      fontSize: 11,
      fontWeight: '500',
      textAlign: 'center',
    },
    accentLabelSelected: {
      color: c.text,
      fontWeight: '600',
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginTop: spacing.sm,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      marginTop: spacing.xs,
    },
    switchCopy: {
      flex: 1,
      gap: spacing.xs,
    },
  });
}
