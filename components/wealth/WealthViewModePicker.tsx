import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '@/constants/theme';
import type { WealthViewMode } from '@/types/wealth';

const MODES: { id: WealthViewMode; label: string }[] = [
  { id: 'total', label: 'Patrimônio total' },
  { id: 'liquid', label: 'Disponível' },
  { id: 'investments', label: 'Investimentos' },
];

type Props = {
  value: WealthViewMode;
  onChange: (mode: WealthViewMode) => void;
};

export function WealthViewModePicker({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {MODES.map((mode) => {
        const active = mode.id === value;
        return (
          <Pressable
            key={mode.id}
            onPress={() => onChange(mode.id)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>
              {mode.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: colors.primaryMuted,
  },
  label: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  labelActive: {
    color: colors.primary,
  },
});
