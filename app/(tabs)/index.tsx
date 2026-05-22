import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  UIManager,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { QuickEntryShortcut } from '@/components/QuickEntryShortcut';
import {
  QuickTransactionSheet,
  type QuickEntryMode,
} from '@/components/QuickTransactionSheet';
import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { FinancialThermometer } from '@/components/FinancialThermometer';
import { GoalProgressBar } from '@/components/GoalProgressBar';
import { SalaryCycleHomeSection } from '@/components/salary-cycle/SalaryCycleHomeSection';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getSalaryCycleDashboard } from '@/services/salary-cycle';
import { syncPayables } from '@/services/payable-sync';
import { getRecentEconomicActivity } from '@/services/financial';
import type { DynamicBudgetSnapshot, GoalProgress, SalaryCycleDashboard } from '@/types';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { EconomicTransaction } from '@/types';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';
import { formatCurrency } from '@/utils/format';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import { loadHomeTabCache, type HomeTabCache } from '@/services/tab-prefetch';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { haptic } from '@/utils/haptics';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

const ACTIVITY_INITIAL_COUNT = 5;
const ACTIVITY_LOAD_MORE_COUNT = 5;
/** Máximo de itens na home; lista completa fica na aba Transações. */
const HOME_ACTIVITY_MAX = 15;
const ACTIVITY_ENTER_STAGGER_MS = 40;
const ACTIVITY_ENTER_DURATION_MS = 220;

type ActivityListItem =
  | {
      kind: 'activity';
      item: EconomicTransaction;
      animateEnter?: boolean;
      enterIndex?: number;
    }
  | { kind: 'load-more'; batchSize: number }
  | { kind: 'see-transactions' };

type BalanceNavCellProps = {
  label: string;
  value?: string;
  valueColor?: string;
  hint?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
  variant?: 'default' | 'advanced';
};

function BalanceNavCell({
  label,
  value,
  valueColor,
  hint,
  onPress,
  style,
  fullWidth,
  variant = 'default',
}: BalanceNavCellProps) {
  const isAdvanced = variant === 'advanced';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.navCell,
        fullWidth && styles.navCellFull,
        isAdvanced && styles.navCellAdvanced,
        pressed && styles.navCellPressed,
        style,
      ]}
      onPress={onPress}
    >
      <View style={styles.navCellBody}>
        <Text style={[styles.navCellLabel, isAdvanced && styles.navCellLabelAdvanced]}>
          {label}
        </Text>
        {value ? (
          <Text style={[styles.metricsValue, valueColor ? { color: valueColor } : null]}>
            {value}
          </Text>
        ) : null}
        {hint ? (
          <Text style={[styles.metricsHint, isAdvanced && styles.navCellHintAdvanced]}>
            {hint}
          </Text>
        ) : null}
      </View>
      <View style={styles.navChevronSlot}>
        <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const initial = getTabCache<HomeTabCache>('index');
  const [balance, setBalance] = useState(initial?.balance ?? 0);
  const [monthlyYield, setMonthlyYield] = useState(initial?.monthlyYield ?? 0);
  const [invested, setInvested] = useState(initial?.invested ?? 0);
  const [monthExpenses, setMonthExpenses] = useState(initial?.monthExpenses ?? 0);
  const [activity, setActivity] = useState<EconomicTransaction[]>(initial?.activity ?? []);
  const [goalProgress, setGoalProgress] = useState<GoalProgress[]>(
    initial?.goalProgress ?? []
  );
  const [budgetSnapshot, setBudgetSnapshot] = useState<DynamicBudgetSnapshot | null>(
    initial?.budgetSnapshot ?? null
  );
  const [salaryCycle, setSalaryCycle] = useState<SalaryCycleDashboard>(
    initial?.salaryCycle ?? getSalaryCycleDashboard()
  );
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);
  const [quickSheetVisible, setQuickSheetVisible] = useState(false);
  const [quickInitialMode, setQuickInitialMode] = useState<QuickEntryMode>('expense');
  const [activityLimit, setActivityLimit] = useState(ACTIVITY_INITIAL_COUNT);
  const [activityTotal, setActivityTotal] = useState(initial?.activityTotal ?? 0);
  const [loadMoreBaseline, setLoadMoreBaseline] = useState(0);

  const applyHomeCache = useCallback((data: HomeTabCache) => {
    setBalance(data.balance);
    setMonthlyYield(data.monthlyYield);
    setInvested(data.invested);
    setMonthExpenses(data.monthExpenses);
    setActivityLimit(ACTIVITY_INITIAL_COUNT);
    setLoadMoreBaseline(0);
    setActivityTotal(data.activityTotal);
    setActivity(data.activity);
    setGoalProgress(data.goalProgress);
    setBudgetSnapshot(data.budgetSnapshot);
    setSalaryCycle(data.salaryCycle);
  }, []);

  const refresh = useCallback(async () => {
    await syncPayables();
    const next = loadHomeTabCache();
    setTabCache('index', next);
    applyHomeCache(next);
  }, [applyHomeCache]);

  useTabScreenFocus('index', refresh, { prefetchSiblings: true });

  const handleLoadMoreActivity = useCallback(() => {
    const cap = Math.min(activityTotal, HOME_ACTIVITY_MAX);
    const nextLimit = Math.min(activityLimit + ACTIVITY_LOAD_MORE_COUNT, cap);
    if (nextLimit <= activityLimit) return;

    haptic.light();
    animateListLayout();
    setLoadMoreBaseline(activity.length);
    setActivityLimit(nextLimit);
    setActivity(getRecentEconomicActivity(nextLimit));
  }, [activity.length, activityLimit, activityTotal]);

  const activityListData = useMemo((): ActivityListItem[] => {
    const cap = Math.min(activityTotal, HOME_ACTIVITY_MAX);
    const canLoadMore = activityLimit < cap;

    const items: ActivityListItem[] = activity.map((item, index) => ({
      kind: 'activity',
      item,
      animateEnter: loadMoreBaseline > 0 && index >= loadMoreBaseline,
      enterIndex: loadMoreBaseline > 0 ? index - loadMoreBaseline : undefined,
    }));

    if (canLoadMore) {
      items.push({ kind: 'load-more', batchSize: Math.min(ACTIVITY_LOAD_MORE_COUNT, cap - activityLimit) });
    } else if (activityTotal > activity.length) {
      items.push({ kind: 'see-transactions' });
    }

    return items;
  }, [activity, activityTotal, activityLimit, loadMoreBaseline]);

  const { promptDeleteEconomic } = useTransactionDelete(refresh);

  const openSalarySettings = () => router.push('/salary-cycle-settings');
  const openSettings = () => router.push('/settings');

  return (
    <SafeAreaView style={styles.safe}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={listStyle}
        data={activityListData}
        keyExtractor={(item) => {
          if (item.kind === 'activity') return item.item.id;
          if (item.kind === 'load-more') return 'activity-load-more';
          return 'activity-see-transactions';
        }}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <View style={styles.homeTopBar}>
              <Text style={styles.greeting}>Visão geral</Text>
              <Pressable
                onPress={openSettings}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Configurações"
              >
                <MaterialIcons name="settings" size={22} color={colors.textMuted} />
              </Pressable>
            </View>

            <SalaryCycleHomeSection
              dashboard={salaryCycle}
              onConfigure={openSalarySettings}
            />

            {budgetSnapshot && (
              <Pressable onPress={() => router.push('/spending-pace')}>
                <SurfaceCard style={styles.thermometerCard}>
                  <View style={styles.goalsHeader}>
                    <Text style={styles.goalsTitle}>Ritmo de gastos</Text>
                    <MaterialIcons
                      name="chevron-right"
                      size={20}
                      color={colors.textSubtle}
                    />
                  </View>
                  <FinancialThermometer
                    snapshot={budgetSnapshot}
                    compact
                    period="cycle"
                  />
                </SurfaceCard>
              </Pressable>
            )}

            {!budgetSnapshot && (
              <Pressable onPress={openSalarySettings}>
                <SurfaceCard style={styles.goalsEmpty}>
                  <Text style={styles.goalsEmptyText}>
                    Configurar ciclo salarial para ver ritmo de gastos
                  </Text>
                  <MaterialIcons
                    name="chevron-right"
                    size={18}
                    color={colors.textSubtle}
                  />
                </SurfaceCard>
              </Pressable>
            )}

            <QuickEntryShortcut
              onSelect={(mode) => {
                setQuickInitialMode(mode);
                setQuickSheetVisible(true);
              }}
            />

            <SurfaceCard variant="elevated" style={styles.balanceCard}>
              <View style={styles.balanceHero}>
                <Text style={styles.balanceLabel}>Saldo total consolidado</Text>
                <Text
                  style={[
                    styles.balanceValue,
                    { color: balance >= 0 ? colors.income : colors.expense },
                  ]}
                >
                  {formatCurrency(balance)}
                </Text>
              </View>

              <View style={[styles.balanceDivider, { backgroundColor: dividerColor }]} />

              <View style={styles.metricsRow}>
                <BalanceNavCell
                  label="Gastos reais no mês"
                  value={formatCurrency(monthExpenses)}
                  valueColor={colors.expense}
                  hint="Por categoria e metas"
                  onPress={() => router.push('/analytics')}
                  style={[
                    styles.metricsCellLeft,
                    { borderRightColor: dividerColor },
                  ]}
                />
                <View style={[styles.metricsCell, styles.metricsCellRight]}>
                  <Text style={styles.metricsLabel}>Rendimento est. mensal</Text>
                  <Text
                    style={[
                      styles.metricsValue,
                      monthlyYield > 0 ? { color: colors.income } : { color: colors.textSubtle },
                    ]}
                  >
                    {monthlyYield > 0 ? formatCurrency(monthlyYield) : '—'}
                  </Text>
                  <Text style={styles.metricsHint}>Projeção local</Text>
                </View>
              </View>

              {invested > 0 && (
                <>
                  <View style={[styles.balanceDivider, { backgroundColor: dividerColor }]} />
                  <BalanceNavCell
                    label="Patrimônio investido"
                    value={formatCurrency(invested)}
                    onPress={() => router.push('/(tabs)/investments')}
                    fullWidth
                  />
                </>
              )}

              {(monthlyYield > 0 || invested > 0) && (
                <Text style={styles.projectionNote}>
                  Projeções locais · não alteram saldo real
                </Text>
              )}

              <BalanceNavCell
                label="Análise avançada"
                hint="Fluxo projetado, saldo comprometido e horizonte longo"
                onPress={() => router.push('/cashflow')}
                fullWidth
                variant="advanced"
              />
            </SurfaceCard>

            {goalProgress.length > 0 && (
              <Pressable onPress={() => router.push('/budget')}>
                <SurfaceCard style={styles.goalsCard}>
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
                </SurfaceCard>
              </Pressable>
            )}

            {goalProgress.length === 0 && budgetSnapshot && (
              <Pressable onPress={() => router.push('/budget')}>
                <SurfaceCard style={styles.goalsEmpty}>
                  <Text style={styles.goalsEmptyText}>Definir metas por categoria</Text>
                  <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
                </SurfaceCard>
              </Pressable>
            )}

            <View style={styles.activitySectionHeader}>
              <Text style={styles.sectionTitle}>Atividade recente</Text>
              {activityTotal > 0 ? (
                <Text style={styles.sectionCount}>{activityTotal}</Text>
              ) : null}
            </View>
          </>
        }
        renderItem={({ item }) => {
          if (item.kind === 'load-more') {
            return (
              <ActivityLoadMoreButton
                batchSize={item.batchSize}
                onPress={handleLoadMoreActivity}
              />
            );
          }

          if (item.kind === 'see-transactions') {
            return (
              <ActivitySeeTransactionsButton
                onPress={() => router.push('/(tabs)/transactions')}
              />
            );
          }

          const target = economicTransactionToCategorizeTarget(item.item);
          const row = (
            <FinancialActivityRow
              variant="economic"
              item={item.item}
              onPress={
                target && canCategorizeTransactionType(item.item.transactionType)
                  ? () => setCategorizeTarget(target)
                  : undefined
              }
              onLongPress={() => promptDeleteEconomic(item.item)}
            />
          );

          if (item.animateEnter) {
            const delay = (item.enterIndex ?? 0) * ACTIVITY_ENTER_STAGGER_MS;
            return (
              <Animated.View
                entering={FadeIn.duration(ACTIVITY_ENTER_DURATION_MS).delay(delay)}
              >
                {row}
              </Animated.View>
            );
          }

          return row;
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          activity.length === 0 ? (
            <EmptyState
              icon="receipt-long"
              message="Sem transações"
              subtitle="Adicione contas e transações para começar."
            />
          ) : null
        }
      />

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={refresh}
      />

      <QuickTransactionSheet
        visible={quickSheetVisible}
        initialMode={quickInitialMode}
        onClose={() => setQuickSheetVisible(false)}
        onCreated={refresh}
      />
    </SafeAreaView>
  );
}

function ActivityLoadMoreButton({
  batchSize,
  onPress,
}: {
  batchSize: number;
  onPress: () => void;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel={`Mostrar mais, ${batchSize} transações`}
    >
      <Animated.View
        entering={FadeIn.duration(ACTIVITY_ENTER_DURATION_MS)}
        style={[styles.activityToggle, animatedStyle]}
      >
        <Text style={styles.activityToggleText}>Mostrar mais</Text>
        <MaterialIcons name="expand-more" size={20} color={colors.primary} />
      </Animated.View>
    </Pressable>
  );
}

function ActivitySeeTransactionsButton({ onPress }: { onPress: () => void }) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel="Ver todas as transações na aba Transações"
    >
      <Animated.View style={[styles.activityToggle, animatedStyle]}>
        <Text style={styles.activityToggleText}>Ver todas em Transações</Text>
        <MaterialIcons name="chevron-right" size={20} color={colors.primary} />
      </Animated.View>
    </Pressable>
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
  homeTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  greeting: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  balanceCard: {
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  balanceHero: {
    gap: spacing.xs,
  },
  balanceLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  balanceValue: {
    fontSize: font.xxl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  balanceDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  metricsCell: {
    flex: 1,
    gap: spacing.xs,
  },
  metricsCellLeft: {
    paddingRight: spacing.md,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  metricsCellRight: {
    paddingLeft: spacing.md,
  },
  metricsLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  metricsValue: {
    fontSize: font.xl,
    fontWeight: '700',
    color: colors.text,
  },
  metricsHint: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
  navCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.xs,
  },
  navCellFull: {
    flex: undefined,
    width: '100%',
  },
  navCellAdvanced: {
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  navCellPressed: {
    opacity: 0.88,
  },
  navCellBody: {
    flex: 1,
    gap: spacing.xs,
  },
  navCellLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  navCellLabelAdvanced: {
    color: colors.primary,
  },
  navCellHintAdvanced: {
    color: colors.textMuted,
  },
  navChevronSlot: {
    width: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  projectionNote: {
    color: colors.textSubtle,
    fontSize: font.sm,
    marginTop: -spacing.xs,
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
  activitySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  sectionCount: {
    color: colors.textSubtle,
    fontSize: font.sm,
  },
  activityToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  activityToggleText: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  separator: {
    height: spacing.sm,
  },
});
