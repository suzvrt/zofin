import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { FinancialThermometer } from '@/components/FinancialThermometer';
import { GoalProgressBar } from '@/components/GoalProgressBar';
import { PayableRow } from '@/components/PayableRow';
import { colors, font, spacing } from '@/constants/theme';
import { getTotalBalance, getTotalEstimatedMonthlyYield } from '@/services/accounts';
import { getDashboard } from '@/services/investments';
import { getPayablesDashboard } from '@/services/payables';
import { syncPayables } from '@/services/payable-sync';
import {
  getCurrentMonthSpending,
  getDynamicBudgetSnapshot,
  getGoalProgressList,
  getRecentEconomicActivity,
} from '@/services/financial';
import type { DynamicBudgetSnapshot, GoalProgress } from '@/types';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { PayableItem, EconomicTransaction } from '@/types';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';
import { formatCurrency, formatDate } from '@/utils/format';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';

const PAYABLES_PREVIEW = 3;

export default function HomeScreen() {
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [monthlyYield, setMonthlyYield] = useState(0);
  const [invested, setInvested] = useState(0);
  const [monthExpenses, setMonthExpenses] = useState(0);
  const [activity, setActivity] = useState<EconomicTransaction[]>([]);
  const [payablesPreview, setPayablesPreview] = useState<PayableItem[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);
  const [goalProgress, setGoalProgress] = useState<GoalProgress[]>([]);
  const [budgetSnapshot, setBudgetSnapshot] = useState<DynamicBudgetSnapshot | null>(
    null
  );
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback(() => {
    void syncPayables().then(() => {
      setBalance(getTotalBalance());
      setMonthlyYield(getTotalEstimatedMonthlyYield());
      setInvested(getDashboard().totalInvested);
      const spending = getCurrentMonthSpending();
      setMonthExpenses(spending.totalExpenses);
      setActivity(getRecentEconomicActivity(10));
      setGoalProgress(getGoalProgressList());
      setBudgetSnapshot(getDynamicBudgetSnapshot());

      const dash = getPayablesDashboard();
      setPendingCount(dash.pendingCount);
      setOverdueCount(dash.overdue.length);
      const next = [...dash.overdue, ...dash.upcoming].slice(0, PAYABLES_PREVIEW);
      setPayablesPreview(next);
    });
  }, []);

  useFocusEffect(load);

  const { promptDeleteEconomic } = useTransactionDelete(load);

  const showPayables = pendingCount > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={activity}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Text style={styles.greeting}>Visão geral</Text>

            <Card style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Saldo disponível</Text>
              <Text
                style={[
                  styles.balanceValue,
                  { color: balance >= 0 ? colors.income : colors.expense },
                ]}
              >
                {formatCurrency(balance)}
              </Text>
              {monthlyYield > 0 && (
                <View style={styles.yieldRow}>
                  <Text style={styles.yieldLabel}>Rendimento estimado mensal</Text>
                  <Text style={styles.yieldValue}>{formatCurrency(monthlyYield)}</Text>
                </View>
              )}
              {invested > 0 && (
                <Text style={styles.investedHint}>
                  Patrimônio investido: {formatCurrency(invested)} · aba Invest.
                </Text>
              )}
              {(monthlyYield > 0 || invested > 0) && (
                <Text style={styles.projectionNote}>
                  Projeções locais · não alteram saldo real
                </Text>
              )}
              <Pressable
                style={styles.analyticsRow}
                onPress={() => router.push('/analytics')}
              >
                <View style={styles.analyticsRowHeader}>
                  <Text style={styles.analyticsLabel}>Gastos reais no mês</Text>
                  <MaterialIcons
                    name="chevron-right"
                    size={20}
                    color={colors.textSubtle}
                  />
                </View>
                <Text style={styles.analyticsValue}>
                  {formatCurrency(monthExpenses)}
                </Text>
                <Text style={styles.analyticsHint}>
                  Ver consumo por categoria e metas
                </Text>
              </Pressable>
            </Card>

            {budgetSnapshot && (
              <Pressable onPress={() => router.push('/budget')}>
                <Card style={styles.thermometerCard}>
                  <View style={styles.goalsHeader}>
                    <Text style={styles.goalsTitle}>Ritmo do mês</Text>
                    <MaterialIcons
                      name="chevron-right"
                      size={20}
                      color={colors.textSubtle}
                    />
                  </View>
                  <FinancialThermometer snapshot={budgetSnapshot} compact />
                </Card>
              </Pressable>
            )}

            {!budgetSnapshot && (
              <Pressable onPress={() => router.push('/budget')}>
                <Card style={styles.goalsEmpty}>
                  <Text style={styles.goalsEmptyText}>
                    Configurar ritmo de gastos
                  </Text>
                  <MaterialIcons
                    name="chevron-right"
                    size={18}
                    color={colors.textSubtle}
                  />
                </Card>
              </Pressable>
            )}

            {goalProgress.length > 0 && (
              <Pressable onPress={() => router.push('/budget')}>
                <Card style={styles.goalsCard}>
                  <View style={styles.goalsHeader}>
                    <Text style={styles.goalsTitle}>Metas do mês</Text>
                    <MaterialIcons
                      name="chevron-right"
                      size={20}
                      color={colors.textSubtle}
                    />
                  </View>
                  {goalProgress.slice(0, 3).map((p) => (
                    <GoalProgressBar key={p.goal.id} progress={p} compact />
                  ))}
                  {goalProgress.length > 3 && (
                    <Text style={styles.goalsMore}>
                      +{goalProgress.length - 3} meta{goalProgress.length - 3 > 1 ? 's' : ''}
                    </Text>
                  )}
                </Card>
              </Pressable>
            )}

            {goalProgress.length === 0 && budgetSnapshot && (
              <Pressable onPress={() => router.push('/budget')}>
                <Card style={styles.goalsEmpty}>
                  <Text style={styles.goalsEmptyText}>Definir metas por categoria</Text>
                  <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
                </Card>
              </Pressable>
            )}

            {showPayables && (
              <View style={styles.payablesBlock}>
                <Pressable onPress={() => router.push('/(tabs)/bills')}>
                  <View style={styles.payablesHeader}>
                    <MaterialIcons name="payments" size={18} color={colors.primary} />
                    <Text style={styles.payablesTitle}>Próximos pagamentos</Text>
                    <View style={styles.payablesBadge}>
                      <Text style={styles.payablesBadgeText}>{pendingCount}</Text>
                    </View>
                    <MaterialIcons
                      name="chevron-right"
                      size={20}
                      color={colors.textSubtle}
                    />
                  </View>
                  {overdueCount > 0 && (
                    <Text style={styles.overdueHint}>
                      {overdueCount} vencido{overdueCount > 1 ? 's' : ''}
                    </Text>
                  )}
                </Pressable>

                {payablesPreview.map((item) => (
                  <PayableRow
                    key={item.id}
                    item={item}
                    onPress={() => router.push('/(tabs)/bills')}
                  />
                ))}
              </View>
            )}

            <Text style={styles.sectionTitle}>Atividade recente</Text>
          </>
        }
        renderItem={({ item }) => {
          const target = economicTransactionToCategorizeTarget(item);
          return (
            <FinancialActivityRow
              variant="economic"
              item={item}
              onPress={
                target && canCategorizeTransactionType(item.transactionType)
                  ? () => setCategorizeTarget(target)
                  : undefined
              }
              onLongPress={() => promptDeleteEconomic(item)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-long"
            message="Sem transações"
            subtitle="Adicione contas e transações para começar."
          />
        }
      />

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={load}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  greeting: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  balanceCard: {
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  balanceLabel: {
    color: colors.textMuted,
    fontSize: font.md,
  },
  balanceValue: {
    fontSize: font.xxxl,
    fontWeight: '700',
    letterSpacing: -1,
  },
  yieldRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  yieldLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
  },
  yieldValue: {
    color: colors.income,
    fontSize: font.lg,
    fontWeight: '600',
  },
  investedHint: {
    color: colors.textMuted,
    fontSize: font.sm,
    marginTop: spacing.sm,
  },
  projectionNote: {
    color: colors.textSubtle,
    fontSize: font.sm,
    marginTop: spacing.xs,
  },
  analyticsRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  analyticsRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  analyticsLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
  },
  analyticsValue: {
    color: colors.expense,
    fontSize: font.xl,
    fontWeight: '700',
  },
  analyticsHint: {
    color: colors.textSubtle,
    fontSize: font.sm,
  },
  thermometerCard: {
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  goalsCard: {
    padding: spacing.md,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  goalsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalsTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  goalsMore: {
    color: colors.textSubtle,
    fontSize: font.sm,
    marginTop: spacing.xs,
  },
  goalsEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  goalsEmptyText: {
    color: colors.textMuted,
    fontSize: font.md,
  },
  payablesBlock: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  payablesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  payablesTitle: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
    flex: 1,
  },
  payablesBadge: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
  payablesBadgeText: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '700',
  },
  overdueHint: {
    color: colors.expense,
    fontSize: font.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  separator: {
    height: spacing.sm,
  },
});
