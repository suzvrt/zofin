import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useFormStyles } from '@/hooks/useFormStyles';
import {
  INCOME_TYPE_HINTS,
  INCOME_TYPE_LABELS,
  INCOME_TYPES,
  type IncomeType,
} from '@/constants/income-type';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  value: IncomeType;
  onChange: (type: IncomeType) => void;
};

export function IncomeTypePicker({value, onChange }: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  return (
    <View style={styles.wrap}>
      <Text style={formStyles.label}>Tipo de entrada</Text>
      <View style={styles.chips}>
        {INCOME_TYPES.map((type) => {
          const selected = value === type;
          return (
            <Pressable
              key={type}
              onPress={() => onChange(type)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                {INCOME_TYPE_LABELS[type]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={formStyles.hintText}>{INCOME_TYPE_HINTS[value]}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  wrap: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  chipSelected: {
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  chipLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '500' },
  chipLabelSelected: { color: c.primary, fontWeight: '600' },
});
}


