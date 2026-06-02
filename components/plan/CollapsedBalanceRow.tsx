import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatCurrency } from '@/utils/format';

type Props = {
  balance: number;
  onPress: () => void;
};

export function CollapsedBalanceRow({balance, onPress }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const color = balance >= 0 ? colors.income : colors.expense;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.label}>Em contas</Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, { color }]}>{formatCurrency(balance)}</Text>
        <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
      </View>
      <Text style={styles.hint}>Saldo real · não é o disponível para gastar</Text>
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  row: {
    paddingVertical: spacing.md,
    gap: spacing.xs,
    marginBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  pressed: { opacity: 0.88 },
  label: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  value: { fontSize: font.lg, fontWeight: '700' },
  hint: { color: c.textSubtle, fontSize: font.sm },
});
}


