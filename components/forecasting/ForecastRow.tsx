import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { GroupedListRow } from '@/components/list/GroupedListRow';
import { LEADING_ICON_SIZE } from '@/components/list/grouped-list-styles';
import { SurfaceCard } from '@/components/SurfaceCard';
import { PROJECTION_TYPE_LABELS } from '@/constants/projection-type';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { FutureTransactionOccurrence } from '@/types/forecasting';
import { formatCurrency, formatFullDate } from '@/utils/format';

type Props = {
  item: FutureTransactionOccurrence;
  showRunningBalance?: number;
  layout?: 'standalone' | 'grouped';
};

export function ForecastRow({ item, showRunningBalance, layout = 'standalone' }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const isIncome = item.direction === 'income';
  const amountColor = isIncome ? colors.income : colors.expense;
  const iconName = isIncome ? 'arrow-downward' : 'arrow-upward';
  const sourceLabel = item.source === 'payable' ? 'Conta agendada' : 'Projeção manual';

  const metaParts = [
    formatFullDate(item.scheduledDate),
    PROJECTION_TYPE_LABELS[item.projectionType],
    sourceLabel,
  ];

  const subtitle = !item.countsInPessimisticProjection && isIncome
    ? 'Não entra no saldo projetado pessimista'
    : undefined;

  const amountLabel = `${isIncome ? '+' : '−'}${formatCurrency(item.amount)}`;

  if (layout === 'grouped') {
    return (
      <GroupedListRow
        showLeadingIcon
        interactive={false}
        leadingIcon={
          <MaterialIcons name={iconName} size={LEADING_ICON_SIZE} color={amountColor} />
        }
        title={item.description}
        meta={metaParts.join(' · ')}
        subtitle={subtitle}
        amount={amountLabel}
        amountColor={amountColor}
        titleStyle={styles.projectedTitle}
      />
    );
  }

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
          {metaParts.join(' · ')}
        </Text>
        {subtitle ? (
          <Text style={styles.excludedHint}>{subtitle}</Text>
        ) : null}
      </View>
      <View style={styles.amountCol}>
        <Text style={[styles.amount, { color: amountColor }]}>{amountLabel}</Text>
        {showRunningBalance !== undefined && (
          <Text style={styles.running}>{formatCurrency(showRunningBalance)}</Text>
        )}
      </View>
    </SurfaceCard>
  );
}

type TimelineRowProps = {
  item: FutureTransactionOccurrence;
  runningBalance: number;
};

export function ForecastTimelineGroupedRow({
  item,
  runningBalance,
}: TimelineRowProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const isIncome = item.direction === 'income';
  const amountColor = isIncome ? colors.income : colors.expense;
  const iconName = isIncome ? 'arrow-downward' : 'arrow-upward';
  const sourceLabel = item.source === 'payable' ? 'Conta agendada' : 'Projeção manual';

  return (
    <GroupedListRow
      showLeadingIcon
      interactive={false}
      leadingIcon={
        <MaterialIcons name={iconName} size={LEADING_ICON_SIZE} color={amountColor} />
      }
      title={item.description}
      meta={[formatFullDate(item.scheduledDate), sourceLabel].join(' · ')}
      subtitle={`Saldo acumulado · ${formatCurrency(runningBalance)}`}
      amount={`${isIncome ? '+' : '−'}${formatCurrency(item.amount)}`}
      amountColor={amountColor}
      titleStyle={styles.projectedTitle}
    />
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  projected: {
    opacity: 0.82,
  },
  projectedTitle: {
    opacity: 0.88,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  title: { color: c.text, fontSize: font.md, fontWeight: '500' },
  meta: { color: c.textMuted, fontSize: font.sm },
  excludedHint: { color: c.textSubtle, fontSize: font.sm, marginTop: 2 },
  amountCol: { alignItems: 'flex-end', gap: 2 },
  amount: { fontSize: font.md, fontWeight: '600' },
  running: { color: c.textSubtle, fontSize: font.sm },
});
}


