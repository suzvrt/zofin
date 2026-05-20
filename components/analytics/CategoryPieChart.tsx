import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import { colors, font, spacing } from '@/constants/theme';
import type { CategoryExpense } from '@/types/analytics';
import { formatCurrency } from '@/utils/format';

type Props = {
  categories: CategoryExpense[];
  total: number;
};

const CHART_SIZE = 200;
const RADIUS = 88;
const INNER_RADIUS = 52;

export function CategoryPieChart({ categories, total }: Props) {
  const pieData = useMemo(
    () =>
      categories.map((cat) => ({
        value: cat.amount,
        color: cat.color,
        text:
          cat.percent >= 0.08
            ? `${Math.round(cat.percent * 100)}%`
            : '',
      })),
    [categories]
  );

  if (total <= 0 || categories.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Sem gastos no período</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <PieChart
        data={pieData}
        donut
        radius={RADIUS}
        innerRadius={INNER_RADIUS}
        innerCircleColor={colors.card}
        centerLabelComponent={() => (
          <View style={styles.center}>
            <Text style={styles.centerLabel}>Total</Text>
            <Text style={styles.centerValue} numberOfLines={1}>
              {formatCurrency(total)}
            </Text>
          </View>
        )}
        showText
        textColor={colors.textMuted}
        textSize={11}
        fontWeight="500"
        strokeColor={colors.card}
        strokeWidth={2}
      />
      <View style={styles.legend}>
        {categories.map((cat) => (
          <View key={`${cat.categoryId ?? 'null'}-${cat.name}`} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: cat.color }]} />
            <Text style={styles.legendName} numberOfLines={1}>
              {cat.name}
            </Text>
            <Text style={styles.legendAmount}>{formatCurrency(cat.amount)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.lg,
    minHeight: CHART_SIZE,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: INNER_RADIUS * 1.6,
  },
  centerLabel: {
    color: colors.textSubtle,
    fontSize: font.sm,
  },
  centerValue: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '700',
    marginTop: 2,
  },
  legend: {
    width: '100%',
    gap: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendName: {
    flex: 1,
    color: colors.textMuted,
    fontSize: font.sm,
  },
  legendAmount: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  empty: {
    minHeight: CHART_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: colors.textSubtle,
    fontSize: font.md,
  },
});
