import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, radius, spacing } from '@/constants/theme';
import type { QuickEntryMode } from '@/components/QuickTransactionSheet';

type Props = {
  onSelect: (mode: QuickEntryMode) => void;
};

const ACTIONS: {
  mode: QuickEntryMode;
  label: string;
  icon: 'arrow-downward' | 'arrow-upward' | 'swap-horiz';
  accent: string;
  muted: string;
}[] = [
  {
    mode: 'expense',
    label: 'Gasto',
    icon: 'arrow-upward',
    accent: colors.expense,
    muted: `${colors.expense}22`,
  },
  {
    mode: 'income',
    label: 'Receita',
    icon: 'arrow-downward',
    accent: colors.income,
    muted: `${colors.income}22`,
  },
  {
    mode: 'transfer',
    label: 'Transferir',
    icon: 'swap-horiz',
    accent: colors.primary,
    muted: colors.primaryMuted,
  },
];

export function QuickEntryShortcut({ onSelect }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <MaterialIcons name="bolt" size={16} color={colors.primary} />
        <Text style={styles.title}>Lançamento rápido</Text>
      </View>
      <View style={styles.row}>
        {ACTIONS.map((action) => (
          <Pressable
            key={action.mode}
            onPress={() => onSelect(action.mode)}
            style={({ pressed }) => [
              styles.pill,
              { backgroundColor: action.muted, borderColor: `${action.accent}44` },
              pressed && styles.pillPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Nova ${action.label.toLowerCase()}`}
          >
            <MaterialIcons name={action.icon} size={15} color={action.accent} />
            <Text style={[styles.pillLabel, { color: action.accent }]}>{action.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  pillPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  pillLabel: {
    fontSize: font.sm,
    fontWeight: '600',
  },
});
