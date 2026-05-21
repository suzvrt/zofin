import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formStyles } from '@/components/form/form-styles';
import {
  PROJECTION_TYPE_HINTS,
  PROJECTION_TYPE_LABELS,
  PROJECTION_TYPES,
} from '@/constants/projection-type';
import { colors, font, radius, spacing } from '@/constants/theme';
import type { ProjectionType } from '@/types/forecasting';

type Props = {
  value: ProjectionType;
  onChange: (type: ProjectionType) => void;
};

export function ProjectionTypePicker({ value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={formStyles.label}>Confiabilidade da projeção</Text>
      <View style={styles.chips}>
        {PROJECTION_TYPES.map((type) => {
          const selected = value === type;
          return (
            <Pressable
              key={type}
              onPress={() => onChange(type)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                {PROJECTION_TYPE_LABELS[type]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={formStyles.hintText}>{PROJECTION_TYPE_HINTS[value]}</Text>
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
  chipLabelSelected: { color: colors.primary },
});
