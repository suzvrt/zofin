import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { GoalProgress } from '@/types/budgeting';
import { formatCurrency } from '@/utils/format';

type Props = {
  progress: GoalProgress;
  compact?: boolean;
};

export function GoalProgressBar({progress, compact }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const { goal, spent, limit, percentUsed, status, remaining } = progress;
  const label =
    goal.categoryId == null
      ? 'Meta global'
      : progress.category?.name ?? goal.categoryName ?? 'Categoria';
  const pct = Math.min(Math.round(percentUsed * 100), 999);
  const barWidth = `${Math.min(percentUsed * 100, 100)}%`;

  const barColor =
    status === 'exceeded'
      ? colors.expense
      : status === 'warning'
        ? colors.warning
        : colors.primary;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.pct, status === 'exceeded' && styles.pctExceeded]}>
          {pct}%
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: barWidth as `${number}%`, backgroundColor: barColor }]} />
      </View>
      {!compact && (
        <View style={styles.footer}>
          <Text style={styles.amounts}>
            {formatCurrency(spent)} de {formatCurrency(limit)}
          </Text>
          {status === 'exceeded' ? (
            <Text style={styles.exceeded}>Excedido em {formatCurrency(spent - limit)}</Text>
          ) : status === 'warning' ? (
            <Text style={styles.warning}>Restam {formatCurrency(remaining)}</Text>
          ) : (
            <Text style={styles.remaining}>Restam {formatCurrency(remaining)}</Text>
          )}
        </View>
      )}
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  wrap: { gap: spacing.xs },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '500',
    flex: 1,
  },
  pct: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  pctExceeded: { color: c.expense },
  track: {
    height: 6,
    backgroundColor: c.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  amounts: { color: c.textMuted, fontSize: font.sm },
  remaining: { color: c.textSubtle, fontSize: font.sm },
  warning: { color: c.warning, fontSize: font.sm },
  exceeded: { color: c.expense, fontSize: font.sm, fontWeight: '500' },
});
}

