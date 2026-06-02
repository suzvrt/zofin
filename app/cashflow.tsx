import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { ForecastRow, ForecastTimelineGroupedRow } from '@/components/forecasting/ForecastRow';
import { LoadMoreRow } from '@/components/list/LoadMoreRow';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { NewFutureTransactionSheet } from '@/components/NewFutureTransactionSheet';
import {
  CASHFLOW_LIST_MORE,
  CASHFLOW_OCCURRENCE_INITIAL,
  CASHFLOW_TIMELINE_INITIAL,
} from '@/constants/list-pagination';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import {
  cancelFutureTransaction,
  getCashFlowDashboard,
} from '@/services/forecasting';
import { MAX_PROJECTION_HORIZON_DAYS } from '@/services/forecasting/horizon';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import type { CashFlowDashboard, FutureTransactionOccurrence } from '@/types';
import { formatCurrency, formatFullDate } from '@/utils/format';
import { buildCashFlowListRows, type CashFlowListRow } from '@/utils/cashflow-list-rows';
import { haptic } from '@/utils/haptics';

function createMetricStyles(c: ThemeColors) {
  return StyleSheet.create({
    block: { gap: spacing.xs },
    muted: { opacity: 0.85 },
    label: {
      color: c.textMuted,
      fontSize: font.sm,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    value: { color: c.text, fontSize: font.xl, fontWeight: '700' },
    hint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  });
}

function MetricBlock({
  label,
  value,
  valueColor,
  hint,
  muted,
}: {
  label: string;
  value: string;
  valueColor?: string;
  hint?: string;
  muted?: boolean;
}) {
  const metricStyles = useThemedStyles(createMetricStyles);
  return (
    <View style={[metricStyles.block, muted && metricStyles.muted]}>
      <Text style={metricStyles.label}>{label}</Text>
      <Text style={[metricStyles.value, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
      {hint ? <Text style={metricStyles.hint}>{hint}</Text> : null}
    </View>
  );
}

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

export default function CashFlowScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { confirm } = useConfirmDialog();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [dashboard, setDashboard] = useState<CashFlowDashboard>(() =>
    getCashFlowDashboard()
  );
  const [occurrenceLimit, setOccurrenceLimit] = useState(CASHFLOW_OCCURRENCE_INITIAL);
  const [timelineLimit, setTimelineLimit] = useState(CASHFLOW_TIMELINE_INITIAL);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDirection, setSheetDirection] = useState<'income' | 'expense'>('expense');

  const load = useCallback(() => {
    setDashboard(getCashFlowDashboard());
  }, []);

  useFocusEffect(
    useCallback(() => {
      setOccurrenceLimit(CASHFLOW_OCCURRENCE_INITIAL);
      setTimelineLimit(CASHFLOW_TIMELINE_INITIAL);
      load();
    }, [load])
  );

  const horizonLabel = useMemo(
    () =>
      `Próximos ${dashboard.horizonDays} dias (máx. ${MAX_PROJECTION_HORIZON_DAYS / 30} meses)`,
    [dashboard.horizonDays]
  );

  const { incomeOccurrences, expenseOccurrences } = useMemo(() => {
    const income: FutureTransactionOccurrence[] = [];
    const expense: FutureTransactionOccurrence[] = [];
    for (const o of dashboard.occurrences) {
      if (o.direction === 'income') income.push(o);
      else expense.push(o);
    }
    return { incomeOccurrences: income, expenseOccurrences: expense };
  }, [dashboard.occurrences]);

  const occurrenceTotal = expenseOccurrences.length + incomeOccurrences.length;
  const timelineTotal = dashboard.timeline.length;

  const occurrenceShown = useMemo(() => {
    let budget = occurrenceLimit;
    const expShown = Math.min(expenseOccurrences.length, budget);
    budget -= expShown;
    const incShown = Math.min(incomeOccurrences.length, budget);
    return expShown + incShown;
  }, [occurrenceLimit, expenseOccurrences.length, incomeOccurrences.length]);

  const canLoadMoreOccurrences = occurrenceShown < occurrenceTotal;
  const canLoadMoreTimeline = timelineLimit < timelineTotal;

  const occurrenceMoreBatch = Math.min(
    CASHFLOW_LIST_MORE,
    occurrenceTotal - occurrenceShown
  );
  const timelineMoreBatch = Math.min(CASHFLOW_LIST_MORE, timelineTotal - timelineLimit);

  const listRows = useMemo(
    () =>
      buildCashFlowListRows({
        expenseOccurrences,
        incomeOccurrences,
        timeline: dashboard.timeline,
        occurrenceLimit,
        timelineLimit,
        occurrenceMoreBatch: canLoadMoreOccurrences ? occurrenceMoreBatch : undefined,
        timelineMoreBatch: canLoadMoreTimeline ? timelineMoreBatch : undefined,
      }),
    [
      expenseOccurrences,
      incomeOccurrences,
      dashboard.timeline,
      occurrenceLimit,
      timelineLimit,
      canLoadMoreOccurrences,
      canLoadMoreTimeline,
      occurrenceMoreBatch,
      timelineMoreBatch,
    ]
  );

  function openSheet(direction: 'income' | 'expense') {
    setSheetDirection(direction);
    setSheetOpen(true);
  }

  function confirmDeleteManual(item: FutureTransactionOccurrence) {
    if (item.source !== 'future_transaction') return;
    confirm({
      title: 'Remover projeção',
      message: `Remover "${item.description}"?`,
      confirmLabel: 'Remover',
      destructive: true,
      onConfirm: () => {
        cancelFutureTransaction(item.sourceId);
        setOccurrenceLimit(CASHFLOW_OCCURRENCE_INITIAL);
        setTimelineLimit(CASHFLOW_TIMELINE_INITIAL);
        load();
      },
    });
  }

  const handleLoadMore = useCallback(
    (target: 'occurrences' | 'timeline') => {
      haptic.light();
      animateListLayout();
      if (target === 'occurrences') {
        setOccurrenceLimit((prev) => prev + CASHFLOW_LIST_MORE);
      } else {
        setTimelineLimit((prev) => prev + CASHFLOW_LIST_MORE);
      }
    },
    []
  );

  const renderRow = useCallback(
    ({ item }: { item: CashFlowListRow }) => {
      if (item.kind === 'load-more') {
        return (
          <LoadMoreRow
            batchSize={item.batchSize}
            onPress={() => handleLoadMore(item.target)}
          />
        );
      }

      if (item.kind === 'occurrence-group') {
        return (
          <GroupedListSection standalone>
            <ListSectionHeader title={item.title} count={item.items.length} />
            <GroupedListCard>
              {item.items.map((occurrence, index) => {
                const canDelete = occurrence.source === 'future_transaction';
                return (
                  <GroupedListItem
                    key={occurrence.id}
                    isFirst={index === 0}
                    onLongPress={
                      canDelete ? () => confirmDeleteManual(occurrence) : undefined
                    }
                    accessibilityHint={
                      canDelete ? 'Mantenha pressionado para excluir' : undefined
                    }
                  >
                    <ForecastRow item={occurrence} layout="grouped" />
                  </GroupedListItem>
                );
              })}
            </GroupedListCard>
          </GroupedListSection>
        );
      }

      return (
        <GroupedListSection standalone>
          <ListSectionHeader title={item.title} count={item.items.length} />
          <GroupedListCard>
            {item.items.map((event, index) => (
              <GroupedListItem key={event.id} isFirst={index === 0}>
                <ForecastTimelineGroupedRow
                  item={event}
                  runningBalance={event.runningBalance ?? 0}
                />
              </GroupedListItem>
            ))}
          </GroupedListCard>
        </GroupedListSection>
      );
    },
    [handleLoadMore, confirmDeleteManual]
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Fluxo projetado' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={listRows}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          initialNumToRender={14}
          maxToRenderPerBatch={14}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          ListHeaderComponent={
            <>
              <Text style={styles.subtitle}>{horizonLabel}</Text>
              <Text style={styles.disclaimer}>
                Saldo real e projeções são separados. Receitas futuras não viram dinheiro
                disponível hoje.
              </Text>

              <SurfaceCard variant="elevated" style={styles.section}>
                <Text style={styles.sectionTag}>Dados reais</Text>
                <MetricBlock
                  label="Saldo atual"
                  value={formatCurrency(dashboard.currentBalance)}
                  valueColor={
                    dashboard.currentBalance >= 0 ? colors.income : colors.expense
                  }
                  hint="Apenas movimentações já registradas"
                />
                <View style={[styles.divider, { backgroundColor: dividerColor }]} />
                <MetricBlock
                  label="Disponível após compromissos"
                  value={formatCurrency(dashboard.availableAfterCommitments)}
                  valueColor={
                    dashboard.availableAfterCommitments >= 0
                      ? colors.income
                      : colors.expense
                  }
                  hint={`Obrigações no horizonte: ${formatCurrency(dashboard.committedObligationsTotal)}`}
                />
              </SurfaceCard>

              <SurfaceCard style={[styles.section, styles.projectedSection]}>
                <Text style={styles.sectionTag}>Projeção conservadora</Text>
                <MetricBlock
                  label="Saldo comprometido (obrigações)"
                  value={formatCurrency(dashboard.committedObligationsTotal)}
                  valueColor={colors.expense}
                  muted
                />
                <View style={[styles.divider, { backgroundColor: dividerColor }]} />
                <MetricBlock
                  label="Receitas futuras (total)"
                  value={formatCurrency(dashboard.futureIncomeTotal)}
                  valueColor={colors.income}
                  hint={`Confirmadas no cenário pessimista: ${formatCurrency(dashboard.futureIncomeConfirmed)}`}
                  muted
                />
                <View style={[styles.divider, { backgroundColor: dividerColor }]} />
                <MetricBlock
                  label="Saldo projetado pessimista"
                  value={formatCurrency(dashboard.projectedBalancePessimistic)}
                  valueColor={
                    dashboard.projectedBalancePessimistic >= 0
                      ? colors.income
                      : colors.expense
                  }
                  hint={`Ao fim do horizonte · ${formatFullDate(dashboard.horizonEndDate)}`}
                  muted
                />
              </SurfaceCard>

              {dashboard.health.criticalBalanceMessage && (
                <SurfaceCard style={styles.alertCard}>
                  <MaterialIcons name="info-outline" size={18} color={colors.textMuted} />
                  <Text style={styles.alertText}>
                    {dashboard.health.criticalBalanceMessage}
                  </Text>
                </SurfaceCard>
              )}

              {dashboard.health.monthlyRemainingMessage && (
                <Text style={styles.healthHint}>
                  {dashboard.health.monthlyRemainingMessage}
                </Text>
              )}

              <View style={styles.actionsRow}>
                <Pressable style={styles.actionChip} onPress={() => openSheet('expense')}>
                  <MaterialIcons name="add" size={18} color={colors.expense} />
                  <Text style={styles.actionChipText}>Obrigação futura</Text>
                </Pressable>
                <Pressable style={styles.actionChip} onPress={() => openSheet('income')}>
                  <MaterialIcons name="add" size={18} color={colors.income} />
                  <Text style={styles.actionChipText}>Receita futura</Text>
                </Pressable>
              </View>
            </>
          }
          renderItem={renderRow}
          ListEmptyComponent={
            dashboard.occurrences.length === 0 ? (
              <EmptyState
                icon="timeline"
                message="Sem projeções no horizonte"
                subtitle="Adicione receitas ou obrigações futuras, ou cadastre contas a pagar."
              />
            ) : null
          }
        />

        <FAB onPress={() => openSheet('expense')} />

        <NewFutureTransactionSheet
          visible={sheetOpen}
          onClose={() => setSheetOpen(false)}
          onCreated={() => {
            setOccurrenceLimit(CASHFLOW_OCCURRENCE_INITIAL);
            setTimelineLimit(CASHFLOW_TIMELINE_INITIAL);
            load();
          }}
          defaultDirection={sheetDirection}
        />
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 100, gap: spacing.sm },
  subtitle: {
    color: c.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  disclaimer: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  section: { gap: spacing.md, marginBottom: spacing.sm },
  projectedSection: { opacity: 0.92 },
  sectionTag: {
    color: c.textSubtle,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
  },
  alertCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  alertText: { flex: 1, color: c.textMuted, fontSize: font.md, lineHeight: 22 },
  healthHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
  actionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  actionChipText: { color: c.textMuted, fontSize: font.sm, fontWeight: '500' },
});
}


