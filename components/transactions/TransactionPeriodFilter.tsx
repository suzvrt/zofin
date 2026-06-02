import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors, font, radius, spacing } from '@/constants/theme';
import { PERIOD_PRESETS } from '@/services/analytics-helpers/period';
import type { PeriodPresetId } from '@/types/analytics';

type Props = {
  /** Active chip — use optimistic / immediate state; see `hooks/useOptimisticSelection.ts`. */
  value: PeriodPresetId;
  onChange: (preset: PeriodPresetId) => void;
};

export function TransactionPeriodFilter({ value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {PERIOD_PRESETS.map((preset) => {
        const active = preset.id === value;
        return (
          <Pressable
            key={preset.id}
            onPress={() => onChange(preset.id)}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
              {preset.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  chipLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  chipLabelActive: {
    color: colors.primary,
  },
});
