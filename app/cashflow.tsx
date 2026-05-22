import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { PressableCard } from '@/components/PressableCard';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { ForecastRow } from '@/components/forecasting/ForecastRow';
import { NewFutureTransactionSheet } from '@/components/NewFutureTransactionSheet';
import { colors, font, spacing } from '@/constants/theme';
import {
  cancelFutureTransaction,
  getCashFlowDashboard,
} from '@/services/forecasting';
import { MAX_PROJECTION_HORIZON_DAYS } from '@/services/forecasting/horizon';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import type { CashFlowDashboard, FutureTransactionOccurrence } from '@/types';
import { formatCurrency, formatFullDate } from '@/utils/format';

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

const metricStyles = StyleSheet.create({
  block: { gap: spacing.xs },
  muted: { opacity: 0.85 },
  label: {
    color: colors.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  hint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
});

export default function CashFlowScreen() {
  const { confirm } = useConfirmDialog();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [dashboard, setDashboard] = useState<CashFlowDashboard>(() =>
    getCashFlowDashboard()
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDirection, setSheetDirection] = useState<'income' | 'expense'>('expense');

  const load = useCallback(() => {
    setDashboard(getCashFlowDashboard());
  }, []);

  useFocusEffect(load);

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
        load();
      },
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Fluxo projetado' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={dashboard.timeline}
        keyExtractor={(item) => `${item.id}-timeline`}
        contentContainerStyle={styles.content}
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
              <Text style={styles.healthHint}>{dashboard.health.monthlyRemainingMessage}</Text>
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

            {expenseOccurrences.length > 0 && (
              <View style={styles.listSection}>
                <Text style={styles.listTitle}>Obrigações futuras</Text>
                <View style={styles.listGroup}>
                  {expenseOccurrences.map((item) => (
                    <PressableCard
                      key={item.id}
                      onLongPress={() => confirmDeleteManual(item)}
                      disabled={item.source !== 'future_transaction'}
                      pressFeedback={item.source === 'future_transaction'}
                      accessibilityHint={
                        item.source === 'future_transaction'
                          ? 'Mantenha pressionado para excluir'
                          : undefined
                      }
                    >
                      <ForecastRow item={item} />
                    </PressableCard>
                  ))}
                </View>
              </View>
            )}

            {incomeOccurrences.length > 0 && (
              <View style={styles.listSection}>
                <Text style={styles.listTitle}>Receitas futuras</Text>
                <View style={styles.listGroup}>
                  {incomeOccurrences.map((item) => (
                    <PressableCard
                      key={item.id}
                      onLongPress={() => confirmDeleteManual(item)}
                      disabled={item.source !== 'future_transaction'}
                      pressFeedback={item.source === 'future_transaction'}
                      accessibilityHint={
                        item.source === 'future_transaction'
                          ? 'Mantenha pressionado para excluir'
                          : undefined
                      }
                    >
                      <ForecastRow item={item} />
                    </PressableCard>
                  ))}
                </View>
              </View>
            )}

            {dashboard.timeline.length > 0 && (
              <View style={styles.listSection}>
                <Text style={styles.listTitle}>Linha do tempo (pessimista)</Text>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <ForecastRow item={item} showRunningBalance={item.runningBalance} />
        )}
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
        onCreated={load}
        defaultDirection={sheetDirection}
      />
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 100, gap: spacing.sm },
  subtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  disclaimer: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  section: { gap: spacing.md, marginBottom: spacing.sm },
  projectedSection: { opacity: 0.92 },
  sectionTag: {
    color: colors.textSubtle,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  alertCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  alertText: { flex: 1, color: colors.textMuted, fontSize: font.md, lineHeight: 22 },
  healthHint: {
    color: colors.textSubtle,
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
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  actionChipText: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  listSection: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  listGroup: {
    gap: spacing.sm,
  },
  listTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
