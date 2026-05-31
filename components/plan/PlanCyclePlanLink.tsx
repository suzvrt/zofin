import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, spacing } from '@/constants/theme';
import type { GoalProgress } from '@/types/budgeting';
import { formatCurrency } from '@/utils/format';

type Props = {
  savingsReserved: number;
  savingsGoal: number;
  spendingLimits: GoalProgress[];
  onPress: () => void;
};

export function PlanCyclePlanLink({
  savingsReserved,
  savingsGoal,
  spendingLimits,
  onPress,
}: Props) {
  const hints: string[] = [];
  if (savingsGoal > 0) {
    hints.push(
      `Poupança ${formatCurrency(savingsReserved)}/${formatCurrency(savingsGoal)}`
    );
  }
  if (spendingLimits.length > 0) {
    hints.push(
      `${spendingLimits.length} limite${spendingLimits.length > 1 ? 's' : ''}`
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Planejar ciclo"
    >
      <MaterialIcons name="tune" size={20} color={colors.primary} />
      <View style={styles.body}>
        <Text style={styles.label}>Planejar ciclo</Text>
        {hints.length > 0 ? (
          <Text style={styles.hint} numberOfLines={1}>
            {hints.join(' · ')}
          </Text>
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  pressed: { opacity: 0.85 },
  body: { flex: 1, gap: 2 },
  label: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  hint: { color: colors.textSubtle, fontSize: font.sm },
});
