import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { AvailableBreakdownSheet } from '@/components/plan/AvailableBreakdownSheet';
import { CollapsedBalanceRow } from '@/components/plan/CollapsedBalanceRow';
import { DailyAllowanceStrip } from '@/components/plan/DailyAllowanceStrip';
import { FinancialPendingBanner } from '@/components/plan/FinancialPendingBanner';
import {
  animateHomeAlertLayout,
  HomeAlertSlot,
} from '@/components/plan/HomeAlertSlot';
import { PlanCyclePlanLink } from '@/components/plan/PlanCyclePlanLink';
import { PlanNudgeBanner } from '@/components/plan/PlanNudgeBanner';
import { PlanHeroSection } from '@/components/plan/PlanHeroSection';
import { UpcomingObligationsSection } from '@/components/plan/UpcomingObligationsSection';
import { useTabQuickEntryOnCreated } from '@/components/navigation/TabQuickEntry';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getCycleForecast } from '@/services/financial-cycle/forecast';
import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import {
  clearHomePendingBannerDismissed,
  dismissHomePendingBanner,
  getCycleSavingsGoal,
  isHomePendingBannerDismissed,
} from '@/services/financial-settings';
import { getPrimaryPlanNudge } from '@/services/plan-nudges';
import type { PlanNudge } from '@/services/plan-nudges';
import { TabScreenHeader } from '@/components/navigation/TabScreenHeader';
import { syncPayablesDebounced } from '@/services/payable-sync-debounced';
import { getCycleBudgetSnapshot } from '@/services/salary-cycle';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import { loadHomeTabCache, type HomeTabCache } from '@/services/tab-prefetch';
import { TAB_FOCUS_REFRESH_DELAY_MS } from '@/constants/tab-transition';
import { useMainTabScreenLayout } from '@/hooks/useMainTabScreenLayout';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { haptic } from '@/utils/haptics';
import type { DynamicBudgetSnapshot, FinancialCycleDashboard, GoalProgress } from '@/types';
import type { CycleForecast } from '@/services/financial-cycle/forecast';

export default function PlanHomeScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useMainTabScreenLayout({ contentGap: spacing.xs });
  const initial = getTabCache<HomeTabCache>('index');

  const [balance, setBalance] = useState(initial?.balance ?? 0);
  const [financialCycle, setFinancialCycle] = useState<FinancialCycleDashboard>(
    initial?.financialCycle ?? getFinancialCycleDashboard()
  );
  const [budgetSnapshot, setBudgetSnapshot] = useState<DynamicBudgetSnapshot | null>(
    initial?.budgetSnapshot ?? null
  );
  const [goalProgress, setGoalProgress] = useState<GoalProgress[]>(
    initial?.goalProgress ?? []
  );
  const [forecast, setForecast] = useState<CycleForecast>(
    initial?.forecast ?? getCycleForecast()
  );
  const [pendingCount, setPendingCount] = useState(initial?.pendingCount ?? 0);
  const [pendingMaxStaleness, setPendingMaxStaleness] = useState<
    HomeTabCache['pendingMaxStaleness']
  >(initial?.pendingMaxStaleness ?? null);
  const [pendingCardDismissed, setPendingCardDismissed] = useState(
    () => isHomePendingBannerDismissed()
  );
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [primaryNudge, setPrimaryNudge] = useState<PlanNudge | null>(() =>
    initial ? getPrimaryPlanNudge() : null
  );

  const applyHomeCache = useCallback((data: HomeTabCache) => {
    setBalance(data.balance);
    setFinancialCycle(data.financialCycle);
    setBudgetSnapshot(data.budgetSnapshot);
    setGoalProgress(data.goalProgress);
    setForecast(data.forecast);
    setPrimaryNudge(getPrimaryPlanNudge());
    if (data.pendingCount === 0) {
      setPendingCardDismissed(false);
      clearHomePendingBannerDismissed();
    }
    setPendingCount(data.pendingCount);
    setPendingMaxStaleness(data.pendingMaxStaleness);
  }, []);

  const refresh = useCallback(async () => {
    await syncPayablesDebounced();
    const next = loadHomeTabCache();
    setTabCache('index', next);
    applyHomeCache(next);
  }, [applyHomeCache]);

  const rehydrateHomeFromCache = useCallback(() => {
    const cached = getTabCache<HomeTabCache>('index');
    if (cached) applyHomeCache(cached);
  }, [applyHomeCache]);

  useTabScreenFocus('index', refresh, {
    deferRefreshMs: TAB_FOCUS_REFRESH_DELAY_MS,
    onFocusSync: rehydrateHomeFromCache,
    prefetchSiblings: true,
  });
  useTabQuickEntryOnCreated(refresh);

  const openCyclePlan = () => router.push('/cycle-plan');
  const openSettings = () => router.push('/settings');
  const openFinancialPendings = () => router.push('/financial-pending');
  const dismissPendingCard = useCallback(() => {
    haptic.select();
    animateHomeAlertLayout();
    dismissHomePendingBanner();
    setPendingCardDismissed(true);
  }, []);
  const showPendingCard = pendingCount > 0 && !pendingCardDismissed;
  const savingsGoal = getCycleSavingsGoal();

  return (
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <ScrollView
        style={[tabLayout.scrollStyle, scrollStyle]}
        contentContainerStyle={tabLayout.contentContainerStyle}
        showsVerticalScrollIndicator={false}
        scrollIndicatorInsets={tabLayout.flatListProps.scrollIndicatorInsets}
      >
        <TabScreenHeader
          title="Plano do ciclo"
          subtitle={
            financialCycle.configured && financialCycle.cycle
              ? financialCycle.cycle.daysRemaining === 1
                ? '1 dia restante neste ciclo'
                : `${financialCycle.cycle.daysRemaining} dias restantes neste ciclo`
              : 'Configure seu ciclo para ver quanto pode gastar'
          }
          trailing={
            <>
              {pendingCount > 0 && (
                <Pressable
                  onPress={openFinancialPendings}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Pendências financeiras"
                >
                  <View style={styles.pendingIconWrapper}>
                    <MaterialIcons
                      name="schedule"
                      size={20}
                      color={
                        pendingMaxStaleness === 'stale_60'
                          ? colors.expense
                          : pendingMaxStaleness === 'stale_30'
                            ? colors.primary
                            : colors.textMuted
                      }
                    />
                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingBadgeText}>{pendingCount}</Text>
                    </View>
                  </View>
                </Pressable>
              )}
              <Pressable
                onPress={openSettings}
                hitSlop={8}
                accessibilityLabel="Configurações"
              >
                <MaterialIcons name="settings" size={22} color={colors.textMuted} />
              </Pressable>
            </>
          }
        />

        <HomeAlertSlot visible={showPendingCard}>
          <FinancialPendingBanner
            count={pendingCount}
            maxStaleness={pendingMaxStaleness}
            onPress={openFinancialPendings}
            onDismiss={dismissPendingCard}
          />
        </HomeAlertSlot>

        <HomeAlertSlot visible={primaryNudge != null}>
          {primaryNudge ? (
            <PlanNudgeBanner
              nudge={primaryNudge}
              onPress={() => {
                if (
                  primaryNudge.kind === 'pace_high' ||
                  primaryNudge.kind === 'over_budget'
                ) {
                  router.push('/spending-pace');
                } else if (primaryNudge.kind === 'cycle_end_soon') {
                  router.push('/cycle-forecast');
                } else {
                  router.push('/cycle-plan');
                }
              }}
            />
          ) : null}
        </HomeAlertSlot>

        <PlanHeroSection
          dashboard={financialCycle}
          onConfigure={openCyclePlan}
          onShowBreakdown={() => setBreakdownOpen(true)}
        />

        <DailyAllowanceStrip
          snapshot={budgetSnapshot}
          forecast={forecast}
          onPressDetail={() => router.push('/spending-pace')}
          onPressForecast={() => router.push('/cycle-forecast')}
          onConfigure={openCyclePlan}
        />

        <UpcomingObligationsSection
          items={financialCycle.obligationsUntilNextCycle}
          onPressItem={(item) =>
            router.push({
              pathname: '/(tabs)/bills',
              params: { focusPayableId: item.id },
            })
          }
          onPressSeeAll={() => router.push('/(tabs)/bills')}
        />

        <PlanCyclePlanLink
          savingsReserved={financialCycle.savingsGoalReserved}
          savingsGoal={savingsGoal}
          spendingLimits={goalProgress}
          onPress={openCyclePlan}
        />

        <CollapsedBalanceRow
          balance={balance}
          onPress={() => router.push('/(tabs)/wallet')}
        />

        <Pressable
          style={styles.historyLink}
          onPress={() => router.push('/history')}
        >
          <MaterialIcons name="history" size={20} color={colors.primary} />
          <Text style={styles.historyLinkText}>Ver histórico e ferramentas</Text>
          <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
        </Pressable>
      </ScrollView>

      <AvailableBreakdownSheet
        visible={breakdownOpen}
        dashboard={financialCycle}
        onClose={() => setBreakdownOpen(false)}
      />

    </SafeAreaView>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  pendingIconWrapper: { flexDirection: 'row', alignItems: 'center' },
  pendingBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  pendingBadgeText: {
    color: c.background,
    fontSize: 10,
    fontWeight: '700',
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  historyLinkText: {
    flex: 1,
    color: c.primary,
    fontSize: font.md,
    fontWeight: '600',
  },
});
}

