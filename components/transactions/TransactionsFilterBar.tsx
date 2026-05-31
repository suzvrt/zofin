import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, spacing } from '@/constants/theme';
import { formatTransactionFilterSummary } from '@/utils/transactions-list-query';
import type { TransactionListFilters } from '@/services/financial/transaction-list-filters';
import type { TransactionDirectionFilter } from '@/services/financial/transaction-list-filters';
import type { TransactionPeriodPresetId } from '@/utils/transactions-list-query';
import { countAllTransactionListFilters } from '@/utils/transactions-list-query';

type Props = {
  direction: TransactionDirectionFilter;
  periodPreset: TransactionPeriodPresetId;
  filters: TransactionListFilters;
  accountName?: string;
  categoryName?: string;
  onPress: () => void;
};

export function TransactionsFilterBar({
  direction,
  periodPreset,
  filters,
  accountName,
  categoryName,
  onPress,
}: Props) {
  const activeCount = countAllTransactionListFilters(direction, periodPreset, filters);
  const summary = formatTransactionFilterSummary(direction, periodPreset, filters, {
    accountName,
    categoryName,
  });
  const hasFilters = activeCount > 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.bar, pressed && styles.barPressed]}
      accessibilityRole="button"
      accessibilityLabel={hasFilters ? `Filtros: ${summary}` : 'Filtrar lista'}
    >
      <MaterialIcons
        name="tune"
        size={18}
        color={hasFilters ? colors.primary : colors.textSubtle}
      />
      <Text
        style={[styles.summary, hasFilters && styles.summaryActive]}
        numberOfLines={1}
      >
        {summary}
      </Text>
      {hasFilters ? <View style={styles.dot} /> : null}
      <MaterialIcons name="expand-more" size={18} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    maxWidth: '100%',
    paddingVertical: spacing.xs,
    paddingRight: spacing.xs,
  },
  barPressed: {
    opacity: 0.65,
  },
  summary: {
    flexShrink: 1,
    color: colors.textSubtle,
    fontSize: font.sm,
    fontWeight: '500',
  },
  summaryActive: {
    color: colors.textMuted,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
});
