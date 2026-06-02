import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { EmptyState } from '@/components/EmptyState';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TransactionDateGroupSection } from '@/components/transactions/TransactionDateGroupSection';
import { TransactionFiltersSheet } from '@/components/transactions/TransactionFiltersSheet';
import { TransactionListReloadIndicator } from '@/components/transactions/TransactionListReloadFeedback';
import { TransactionPeriodFilter } from '@/components/transactions/TransactionPeriodFilter';
import {
  TabListSkeletonHeader,
  TabListSkeletonRow,
  skeletonListKeys,
} from '@/components/Skeleton';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import {
  TRANSACTION_LIST_DEFAULT_PERIOD,
  TRANSACTION_LIST_HARD_CAP,
} from '@/constants/list-pagination';
import { clearTabCache, getTabCache, setTabCache } from '@/services/tab-data-cache';
import {
  loadTransactionsTabCache,
  type TransactionsTabCache,
} from '@/services/tab-prefetch';
import { hasUpcomingLedgerEntries } from '@/services/financial';
import {
  DEFAULT_TRANSACTION_LIST_FILTERS,
  type TransactionDirectionFilter,
  type TransactionListFilters,
} from '@/services/financial/transaction-list-filters';
import { invalidateAfterTransactionWrite } from '@/services/transaction-cache-invalidation';
import { FAB } from '@/components/FAB';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import type { PeriodPresetId } from '@/types/analytics';
import type { EconomicTransaction } from '@/types';
import { useListFilterReload } from '@/hooks/useOptimisticSelection';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';
import { haptic } from '@/utils/haptics';
import {
  buildTransactionListRows,
  type TransactionListRow,
} from '@/utils/transaction-list-sections';
import {
  countAllTransactionListFilters,
  formatTransactionFilterSummary,
} from '@/utils/transactions-list-query';
import { getAccounts } from '@/services/accounts';
import { getCategory } from '@/services/category-services';

type TransactionsNavCardProps = {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  onPress: () => void;
};

function TransactionsNavCard({ icon, title, onPress }: TransactionsNavCardProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.navCardPress, pressed && styles.navCardPressed]}
      accessibilityRole="button"
    >
      <SurfaceCard style={styles.navCard}>
        <MaterialIcons
          name="chevron-right"
          size={18}
          color={colors.textSubtle}
          style={styles.navCardChevron}
        />
        <View style={styles.navCardContent}>
          <View style={styles.navCardIcon}>
            <MaterialIcons name={icon} size={20} color={colors.primary} />
          </View>
          <Text style={styles.navCardTitle} numberOfLines={2}>
            {title}
          </Text>
        </View>
      </SurfaceCard>
    </Pressable>
  );
}

function loadHistorySnapshot(
  periodPreset: PeriodPresetId,
  direction: TransactionDirectionFilter,
  filters: TransactionListFilters
): TransactionsTabCache {
  return loadTransactionsTabCache({ periodPreset, direction, filters });
}

export default function HistoryScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const listContentStyle = {
    paddingHorizontal: spacing.md,
    paddingBottom: 100,
    gap: spacing.sm,
  };

  const initial = getTabCache<TransactionsTabCache>('transactions');

  useEffect(() => {
    const cached = getTabCache<TransactionsTabCache>('transactions');
    if (cached != null && cached.periodPreset == null) {
      clearTabCache('transactions');
    }
  }, []);

  const [periodPreset, setPeriodPreset] = useState<PeriodPresetId>(
    initial?.periodPreset ?? TRANSACTION_LIST_DEFAULT_PERIOD
  );
  const [direction, setDirection] = useState<TransactionDirectionFilter>(
    initial?.direction ?? 'all'
  );
  const [filters, setFilters] = useState<TransactionListFilters>(
    initial?.filters ?? DEFAULT_TRANSACTION_LIST_FILTERS
  );
  const [transactions, setTransactions] = useState<EconomicTransaction[]>(
    initial?.transactions ?? []
  );
  const [transactionsTotal, setTransactionsTotal] = useState(
    initial?.transactionsTotal ?? 0
  );
  const [hasUpcoming, setHasUpcoming] = useState(initial?.hasUpcoming ?? false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [filtersSheetVisible, setFiltersSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const isCapped = transactionsTotal > TRANSACTION_LIST_HARD_CAP;
  const filterBadgeCount = countAllTransactionListFilters(direction, periodPreset, filters);

  const filterSummary = useMemo(() => {
    const accountName =
      filters.accountId != null
        ? getAccounts().find((a) => a.id === filters.accountId)?.name
        : undefined;
    const categoryName =
      typeof filters.categoryId === 'number'
        ? getCategory(filters.categoryId)?.name
        : undefined;
    return formatTransactionFilterSummary(direction, periodPreset, filters, {
      accountName,
      categoryName,
    });
  }, [direction, periodPreset, filters]);

  const applyDataSnapshot = useCallback((snapshot: TransactionsTabCache) => {
    setTransactions(snapshot.transactions);
    setTransactionsTotal(snapshot.transactionsTotal);
    setHasUpcoming(snapshot.hasUpcoming);
    setTabCache('transactions', snapshot);
  }, []);

  const applySnapshot = useCallback((snapshot: TransactionsTabCache) => {
    setPeriodPreset(snapshot.periodPreset);
    setDirection(snapshot.direction);
    setFilters(snapshot.filters);
    applyDataSnapshot(snapshot);
  }, [applyDataSnapshot]);

  const refresh = useCallback(() => {
    const snapshot = loadHistorySnapshot(periodPreset, direction, filters);
    applySnapshot(snapshot);
  }, [periodPreset, direction, filters, applySnapshot]);

  const { showPlaceholder } = useTabScreenFocus('transactions', refresh);
  const { isReloading: isFilterReloading, runReload } = useListFilterReload();
  const isInitialSkeleton = showPlaceholder && transactions.length === 0;
  const showListPlaceholder = isInitialSkeleton || isFilterReloading;

  const refreshAfterMutation = useCallback(() => {
    invalidateAfterTransactionWrite();
    refresh();
  }, [refresh]);

  const { promptDeleteEconomic } = useTransactionDelete(refreshAfterMutation);

  const reloadWithFilters = useCallback(
    (
      nextPeriod: PeriodPresetId,
      nextDirection: TransactionDirectionFilter,
      nextFilters: TransactionListFilters
    ) => {
      runReload(
        () => {
          setPeriodPreset(nextPeriod);
          setDirection(nextDirection);
          setFilters(nextFilters);
          clearTabCache('transactions');
        },
        () => {
          const snapshot = loadHistorySnapshot(nextPeriod, nextDirection, nextFilters);
          applyDataSnapshot(snapshot);
        }
      );
    },
    [applyDataSnapshot, runReload]
  );

  const handlePeriodChange = useCallback(
    (next: PeriodPresetId) => {
      haptic.select();
      reloadWithFilters(next, direction, filters);
    },
    [direction, filters, reloadWithFilters]
  );

  const handleFiltersApply = useCallback(
    (nextDirection: TransactionDirectionFilter, nextFilters: TransactionListFilters) => {
      reloadWithFilters(periodPreset, nextDirection, nextFilters);
    },
    [periodPreset, reloadWithFilters]
  );

  const transactionListRows = useMemo(
    () => buildTransactionListRows(transactions),
    [transactions]
  );

  const firstGroupId = useMemo(
    () => transactionListRows.find((row) => row.kind === 'date-group')?.id,
    [transactionListRows]
  );

  const handleTransactionPress = useCallback(
    (tx: EconomicTransaction) => {
      const target = economicTransactionToCategorizeTarget(tx);
      if (target && canCategorizeTransactionType(tx.transactionType)) {
        setCategorizeTarget(target);
        return;
      }
      if (tx.source === 'account') {
        haptic.select();
        router.push(`/transaction/${tx.sourceId}`);
      }
    },
    [router]
  );

  const handleTransactionCategorize = useCallback((tx: EconomicTransaction) => {
    const target = economicTransactionToCategorizeTarget(tx);
    if (target && canCategorizeTransactionType(tx.transactionType)) {
      setCategorizeTarget(target);
    }
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: TransactionListRow | string }) => {
      if (showListPlaceholder) return <TabListSkeletonRow variant="list" />;

      const row = item as TransactionListRow;
      if (row.kind !== 'date-group') return null;

      return (
        <TransactionDateGroupSection
          label={row.label}
          transactions={row.items}
          lineColor={dividerColor}
          first={row.id === firstGroupId}
          onPress={handleTransactionPress}
          onDelete={promptDeleteEconomic}
          onCategorize={handleTransactionCategorize}
        />
      );
    },
    [
      showListPlaceholder,
      dividerColor,
      firstGroupId,
      handleTransactionPress,
      handleTransactionCategorize,
      promptDeleteEconomic,
    ]
  );

  const listHeader = useMemo(() => {
    if (isInitialSkeleton) {
      return <TabListSkeletonHeader variant="transactions" />;
    }

    return (
      <View style={styles.headerBlock}>
        <View style={styles.shortcutsRow}>
          {hasUpcoming ? (
            <View style={styles.shortcutCell}>
              <TransactionsNavCard
                icon="event"
                title="Lançamentos futuros"
                onPress={() => router.push('/upcoming-transactions')}
              />
            </View>
          ) : null}

          <View style={styles.shortcutCell}>
            <TransactionsNavCard
              icon="timeline"
              title="Fluxo projetado"
              onPress={() => router.push('/cashflow')}
            />
          </View>
        </View>

        <TransactionPeriodFilter value={periodPreset} onChange={handlePeriodChange} />

        <Pressable
          onPress={() => setFiltersSheetVisible(true)}
          style={({ pressed }) => [styles.filterBar, pressed && styles.filterBarPressed]}
          accessibilityRole="button"
        >
          <MaterialIcons name="filter-list" size={20} color={colors.primary} />
          <Text style={styles.filterBarLabel} numberOfLines={1}>
            {filterSummary}
          </Text>
          {filterBadgeCount > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{filterBadgeCount}</Text>
            </View>
          ) : null}
          <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
        </Pressable>

        {isFilterReloading ? <TransactionListReloadIndicator /> : null}

        {isCapped ? (
          <SurfaceCard style={styles.capBanner}>
            <Text style={styles.capBannerText}>
              Mostrando {TRANSACTION_LIST_HARD_CAP} de {transactionsTotal} — refine conta,
              categoria ou período.
            </Text>
          </SurfaceCard>
        ) : null}
      </View>
    );
  }, [
    isInitialSkeleton,
    isFilterReloading,
    hasUpcoming,
    router,
    periodPreset,
    handlePeriodChange,
    filterSummary,
    filterBadgeCount,
    isCapped,
    transactionsTotal,
  ]);

  return (
    <>
      <Stack.Screen options={{ title: 'Histórico' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={[styles.list, listStyle]}
          data={showListPlaceholder ? skeletonListKeys(4) : transactionListRows}
          keyExtractor={(item) =>
            showListPlaceholder ? (item as string) : (item as TransactionListRow).id
          }
          contentContainerStyle={listContentStyle}
          contentInsetAdjustmentBehavior="never"
          ListHeaderComponent={listHeader}
          renderItem={renderItem}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            showListPlaceholder ? null : transactions.length === 0 ? (
              <EmptyState
                icon="receipt-long"
                message="Nenhuma transação neste período"
                subtitle='Altere o período ou toque em "Filtrar". Use "+" para registrar.'
              />
            ) : null
          }
        />

        <FAB onPress={() => setSheetVisible(true)} />

        <NewTransactionSheet
          visible={sheetVisible}
          onClose={() => setSheetVisible(false)}
          onCreated={() => {
            invalidateAfterTransactionWrite();
            refresh();
            setHasUpcoming(hasUpcomingLedgerEntries());
          }}
        />

        <TransactionFiltersSheet
          visible={filtersSheetVisible}
          direction={direction}
          filters={filters}
          onClose={() => setFiltersSheetVisible(false)}
          onApply={handleFiltersApply}
        />

        <CategorizeTransactionSheet
          visible={categorizeTarget != null}
          target={categorizeTarget}
          onClose={() => setCategorizeTarget(null)}
          onSaved={refreshAfterMutation}
        />
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  list: { flex: 1, backgroundColor: c.background },
  headerBlock: {
    gap: spacing.md,
    marginBottom: spacing.sm,
    paddingTop: spacing.sm,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'stretch',
  },
  shortcutCell: {
    flex: 1,
    minWidth: 0,
  },
  navCardPress: {
    flex: 1,
    borderRadius: radius.md,
  },
  navCardPressed: {
    opacity: 0.9,
  },
  navCard: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    minHeight: 108,
    overflow: 'hidden',
  },
  navCardChevron: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  navCardContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  navCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCardTitle: {
    color: c.text,
    fontSize: font.sm,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  filterBarPressed: {
    opacity: 0.9,
  },
  filterBarLabel: {
    flex: 1,
    color: c.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  filterBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  filterBadgeText: {
    color: c.inkOnPrimary,
    fontSize: font.sm,
    fontWeight: '700',
  },
  capBanner: {
    padding: spacing.md,
    backgroundColor: c.primaryMuted,
  },
  capBannerText: {
    color: c.textMuted,
    fontSize: font.sm,
    lineHeight: 18,
  },
});
}


