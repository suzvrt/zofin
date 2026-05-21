import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formStyles } from '@/components/form/form-styles';
import {
  INCOME_TYPE_HINTS,
  INCOME_TYPE_LABELS,
  INCOME_TYPES,
  type IncomeType,
} from '@/constants/income-type';
import { colors, font, radius, spacing } from '@/constants/theme';

type Props = {
  value: IncomeType;
  onChange: (type: IncomeType) => void;
};

export function IncomeTypePicker({ value, onChange }: Props) {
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

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  chipLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  chipLabelSelected: { color: colors.primary, fontWeight: '600' },
});
