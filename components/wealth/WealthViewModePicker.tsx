import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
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

export function WealthViewModePicker({value, onChange }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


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

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: c.primaryMuted,
  },
  label: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  labelActive: {
    color: c.primary,
  },
});
}


