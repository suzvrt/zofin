import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import { colors, font, radius, spacing } from '@/constants/theme';
import type { CategoryExpense } from '@/types/analytics';
import { formatCurrency } from '@/utils/format';

import { computeDonutSliceLabels } from './pie-slice-labels';

type Props = {
  categories: CategoryExpense[];
  total: number;
};

const RADIUS = 88;
const INNER_RADIUS = 52;
const CHART_SIZE = RADIUS * 2;
const LABEL_RADIUS = (RADIUS + INNER_RADIUS) / 2;
const LABEL_BOX = 36;

export function CategoryPieChart({ categories, total }: Props) {
  const pieData = useMemo(
    () =>
      categories.map((cat) => ({
        value: cat.amount,
        color: cat.color,
      })),
    [categories]
  );

  const sliceLabels = useMemo(
    () =>
      computeDonutSliceLabels(
        categories.map((cat) => ({
          key: `${cat.categoryId ?? 'null'}-${cat.name}`,
          value: cat.amount,
          percent: cat.percent,
        })),
        RADIUS,
        RADIUS,
        LABEL_RADIUS
      ),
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
      <View style={styles.chartFrame}>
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
          showText={false}
          focusOnPress={false}
          strokeColor={colors.card}
          strokeWidth={2}
        />
        <View style={styles.labelsLayer} pointerEvents="none">
          {sliceLabels.map((label) => (
            <View
              key={label.key}
              style={[
                styles.labelAnchor,
                {
                  left: label.x - LABEL_BOX / 2,
                  top: label.y - LABEL_BOX / 2,
                  width: LABEL_BOX,
                  height: LABEL_BOX,
                },
              ]}
            >
              <View style={styles.labelPill}>
                <Text style={styles.labelText}>{label.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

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
  },
  chartFrame: {
    width: CHART_SIZE,
    height: CHART_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelsLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  labelAnchor: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelPill: {
    backgroundColor: 'rgba(15, 17, 21, 0.88)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(245, 247, 250, 0.12)',
  },
  labelText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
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
