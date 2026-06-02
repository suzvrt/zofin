import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useFormStyles } from '@/hooks/useFormStyles';
import {
  PROJECTION_TYPE_HINTS,
  PROJECTION_TYPE_LABELS,
  PROJECTION_TYPES,
} from '@/constants/projection-type';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { ProjectionType } from '@/types/forecasting';

type Props = {
  value: ProjectionType;
  onChange: (type: ProjectionType) => void;
};

export function ProjectionTypePicker({value, onChange }: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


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
  chipLabelSelected: { color: c.primary },
});
}


