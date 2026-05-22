import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import { PROJECTION_TYPE_LABELS } from '@/constants/projection-type';
import { colors, font, spacing } from '@/constants/theme';
import type { FutureTransactionOccurrence } from '@/types/forecasting';
import { formatCurrency, formatFullDate } from '@/utils/format';

type Props = {
  item: FutureTransactionOccurrence;
  showRunningBalance?: number;
};

export function ForecastRow({ item, showRunningBalance }: Props) {
  const isIncome = item.direction === 'income';
  const amountColor = isIncome ? colors.income : colors.expense;
  const iconName = isIncome ? 'arrow-downward' : 'arrow-upward';
  const sourceLabel = item.source === 'payable' ? 'Conta agendada' : 'Projeção manual';

  return (
    <SurfaceCard style={[styles.row, styles.projected]}>
      <View style={[styles.iconWrap, { backgroundColor: `${amountColor}14` }]}>
        <MaterialIcons name={iconName} size={16} color={amountColor} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.description}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatFullDate(item.scheduledDate)}
          {' · '}
          {PROJECTION_TYPE_LABELS[item.projectionType]}
          {' · '}
          {sourceLabel}
        </Text>
        {!item.countsInPessimisticProjection && isIncome && (
          <Text style={styles.excludedHint}>Não entra no saldo projetado pessimista</Text>
        )}
      </View>
      <View style={styles.amountCol}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {isIncome ? '+' : '−'}
          {formatCurrency(item.amount)}
        </Text>
        {showRunningBalance !== undefined && (
          <Text style={styles.running}>{formatCurrency(showRunningBalance)}</Text>
        )}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  projected: {
    opacity: 0.82,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  meta: { color: colors.textMuted, fontSize: font.sm },
  excludedHint: { color: colors.textSubtle, fontSize: font.sm, marginTop: 2 },
  amountCol: { alignItems: 'flex-end', gap: 2 },
  amount: { fontSize: font.md, fontWeight: '600' },
  running: { color: colors.textSubtle, fontSize: font.sm },
});
