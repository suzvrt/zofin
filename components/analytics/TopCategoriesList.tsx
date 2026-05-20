import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '@/constants/theme';
import type { CategoryExpense } from '@/types/analytics';
import { formatCurrency } from '@/utils/format';

type Props = {
  categories: CategoryExpense[];
  total: number;
};

export function TopCategoriesList({ categories, total }: Props) {
  if (categories.length === 0) return null;

  return (
    <View style={styles.list}>
      {categories.map((cat, index) => {
        const share = total > 0 ? cat.amount / total : 0;
        return (
          <View key={`${cat.categoryId ?? 'x'}-${cat.name}`} style={styles.row}>
            <View style={styles.rankCol}>
              <Text style={styles.rank}>{index + 1}</Text>
            </View>
            <View style={styles.main}>
              <View style={styles.nameRow}>
                <View style={[styles.dot, { backgroundColor: cat.color }]} />
                <Text style={styles.name} numberOfLines={1}>
                  {cat.name}
                </Text>
                <Text style={styles.amount}>{formatCurrency(cat.amount)}</Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.min(share * 100, 100)}%`,
                      backgroundColor: cat.color,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  rankCol: {
    width: 20,
    paddingTop: 2,
  },
  rank: {
    color: colors.textSubtle,
    fontSize: font.sm,
    fontWeight: '600',
  },
  main: { flex: 1, gap: spacing.xs },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.sm,
  },
  name: {
    flex: 1,
    color: colors.text,
    fontSize: font.md,
    fontWeight: '500',
  },
  amount: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  track: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.sm,
    opacity: 0.85,
  },
});
