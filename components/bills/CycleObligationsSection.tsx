import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { CycleBillRow } from '@/components/salary-cycle/CycleBillRow';
import { SurfaceCard } from '@/components/SurfaceCard';
import { colors, font, spacing } from '@/constants/theme';
import type { PayableItem } from '@/types/payables';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';
import { formatCurrency, formatFullDate } from '@/utils/format';

function pendingSummaryLabel(count: number): string {
  if (count === 1) return '1 pendente';
  return `${count} pendentes`;
}

type Props = {
  dashboard: SalaryCycleDashboard;
  onPressItem: (item: PayableItem) => void;
  /** Exibe rótulo antes da lista geral (vencidas, templates, etc.). */
  showOtherDivider?: boolean;
};

export function CycleObligationsSection({
  dashboard,
  onPressItem,
  showOtherDivider = true,
}: Props) {
  const { pending, paid } = useMemo(() => {
    const all = dashboard.obligationsUntilNextPay;
    return {
      pending: all.filter((b) => b.status !== 'paid'),
      paid: all.filter((b) => b.status === 'paid'),
    };
  }, [dashboard.obligationsUntilNextPay]);

  if (!dashboard.configured || !dashboard.cycle) return null;
  if (dashboard.obligationsUntilNextPay.length === 0) return null;

  const nextPayLabel = formatFullDate(dashboard.cycle.nextPayDate);

  return (
    <View style={styles.wrap}>
      <Text style={styles.blockTitle}>Neste ciclo</Text>
      <Text style={styles.blockSubtitle}>
        Vencimento antes de {nextPayLabel}
      </Text>
      <SurfaceCard variant="elevated" style={styles.summaryCard}>
        <Text style={styles.summaryValue}>
          {pendingSummaryLabel(dashboard.pendingObligationsCount)}
          <Text style={styles.summaryDot}> · </Text>
          {formatCurrency(dashboard.pendingObligationsTotal)}
        </Text>
        <Text style={styles.summaryHint}>
          {dashboard.obligationsUntilNextPay.length} conta
          {dashboard.obligationsUntilNextPay.length !== 1 ? 's' : ''} no período
        </Text>
      </SurfaceCard>

      {pending.length > 0 ? (
        <GroupedListSection>
          <ListSectionHeader title="Pendentes" nested />
          <GroupedListCard>
            {pending.map((bill, index) => (
              <GroupedListItem
                key={bill.id}
                isFirst={index === 0}
                onPress={() => onPressItem(bill)}
              >
                <CycleBillRow item={bill} />
              </GroupedListItem>
            ))}
          </GroupedListCard>
        </GroupedListSection>
      ) : null}

      {paid.length > 0 ? (
        <GroupedListSection>
          <ListSectionHeader title="Pagas" nested />
          <GroupedListCard>
            {paid.map((bill, index) => (
              <GroupedListItem
                key={bill.id}
                isFirst={index === 0}
                onPress={() => onPressItem(bill)}
              >
                <CycleBillRow item={bill} />
              </GroupedListItem>
            ))}
          </GroupedListCard>
        </GroupedListSection>
      ) : null}

      {showOtherDivider ? (
        <Text style={styles.dividerLabel}>Demais compromissos</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, marginBottom: spacing.md },
  blockTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  blockSubtitle: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    marginTop: -spacing.xs,
  },
  summaryCard: { padding: spacing.md, gap: spacing.xs },
  summaryValue: {
    color: colors.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  summaryDot: { color: colors.textMuted, fontWeight: '400' },
  summaryHint: { color: colors.textSubtle, fontSize: font.sm },
  dividerLabel: {
    color: colors.textSubtle,
    fontSize: font.sm,
    fontWeight: '500',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
});
