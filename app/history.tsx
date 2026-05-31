import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { EmptyState } from '@/components/EmptyState';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { SurfaceCard } from '@/components/SurfaceCard';
import { TransactionDateSeparator } from '@/components/TransactionDateSeparator';
import {
  TabListSkeletonHeader,
  TabListSkeletonRow,
  skeletonListKeys,
} from '@/components/Skeleton';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import {
  loadTransactionsTabCache,
  TRANSACTIONS_PAGE_INITIAL,
  TRANSACTIONS_PAGE_MORE,
  type TransactionsTabCache,
} from '@/services/tab-prefetch';
import {
  getEconomicTransactionCount,
  getRealizedEconomicTransactions,
  hasUpcomingLedgerEntries,
} from '@/services/financial';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { FAB } from '@/components/FAB';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { colors, font, radius, spacing } from '@/constants/theme';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import type { EconomicTransaction } from '@/types';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';
import { haptic } from '@/utils/haptics';
import {
  buildTransactionListRows,
  type TransactionListRow,
} from '@/utils/transaction-list-sections';

const LIST_ENTER_STAGGER_MS = 40;
const LIST_ENTER_DURATION_MS = 220;

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

type TransactionsNavCardProps = {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  onPress: () => void;
};

function TransactionsNavCard({ icon, title, onPress }: TransactionsNavCardProps) {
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

function ListEnterFade({
  animateEnter,
  enterIndex,
  children,
}: {
  animateEnter?: boolean;
  enterIndex?: number;
  children: React.ReactNode;
}) {
  if (!animateEnter) return <>{children}</>;

  const delay = (enterIndex ?? 0) * LIST_ENTER_STAGGER_MS;
  return (
    <Animated.View entering={FadeIn.duration(LIST_ENTER_DURATION_MS).delay(delay)}>
      {children}
    </Animated.View>
  );
}

function LoadMoreButton({ batchSize, onPress }: { batchSize: number; onPress: () => void }) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel={`Mostrar mais, ${batchSize} transações`}
    >
      <Animated.View entering={FadeIn.duration(LIST_ENTER_DURATION_MS)}>
        <Animated.View style={[styles.loadMore, animatedStyle]}>
          <Text style={styles.loadMoreText}>Mostrar mais</Text>
          <MaterialIcons name="expand-more" size={20} color={colors.primary} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const router = useRouter();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const listContentStyle = {
    paddingHorizontal: spacing.md,
    paddingBottom: 100,
    gap: spacing.sm,
  };
  const initial = getTabCache<TransactionsTabCache>('transactions');
  const [transactions, setTransactions] = useState<EconomicTransaction[]>(
    initial?.transactions ?? []
  );
  const [transactionsTotal, setTransactionsTotal] = useState(
    initial?.transactionsTotal ?? 0
  );
  const [listLimit, setListLimit] = useState(TRANSACTIONS_PAGE_INITIAL);
  const [loadMoreBaseline, setLoadMoreBaseline] = useState(0);
  const [hasUpcoming, setHasUpcoming] = useState(initial?.hasUpcoming ?? false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const canLoadMore = transactions.length < transactionsTotal;

  const refresh = useCallback(() => {
    setLoadMoreBaseline(0);
    setTransactions(getRealizedEconomicTransactions({ limit: listLimit }));
    setTransactionsTotal(getEconomicTransactionCount());
    setHasUpcoming(hasUpcomingLedgerEntries());
    setTabCache('transactions', loadTransactionsTabCache(listLimit));
  }, [listLimit]);

  const { showPlaceholder } = useTabScreenFocus('transactions', refresh);
  const isSkeleton = showPlaceholder && transactions.length === 0;

  const { promptDeleteEconomic } = useTransactionDelete(refresh);

  const handleLoadMore = useCallback(() => {
    const nextLimit = listLimit + TRANSACTIONS_PAGE_MORE;
    if (nextLimit <= listLimit || transactions.length >= transactionsTotal) return;

    haptic.light();
    animateListLayout();
    setLoadMoreBaseline(transactions.length);
    setListLimit(nextLimit);
    setTransactions(getRealizedEconomicTransactions({ limit: nextLimit }));
  }, [listLimit, transactions.length, transactionsTotal]);

  const loadMoreBatch = useMemo(
    () => Math.min(TRANSACTIONS_PAGE_MORE, transactionsTotal - transactions.length),
    [transactions.length, transactionsTotal]
  );

  const skeletonKeys = skeletonListKeys(5);

  const transactionListItems = useMemo(
    () =>
      buildTransactionListRows(transactions, {
        loadMoreBaseline,
        loadMoreBatch: canLoadMore ? loadMoreBatch : undefined,
      }),
    [transactions, loadMoreBaseline, canLoadMore, loadMoreBatch]
  );

  const firstDateGroupId = useMemo(
    () => transactionListItems.find((row) => row.kind === 'date-group')?.id,
    [transactionListItems]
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

  const listHeader = useMemo(() => {
    if (isSkeleton) {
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
      </View>
    );
  }, [isSkeleton, hasUpcoming, router]);

  return (
    <>
      <Stack.Screen options={{ title: 'Histórico' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={[styles.list, listStyle]}
          data={isSkeleton ? skeletonKeys : transactionListItems}
          keyExtractor={(item) =>
            isSkeleton ? (item as string) : (item as TransactionListRow).id
          }
          contentContainerStyle={listContentStyle}
          contentInsetAdjustmentBehavior="never"
          ListHeaderComponent={listHeader}
        renderItem={({ item }) => {
          if (isSkeleton) return <TabListSkeletonRow variant="list" />;
          const row = item as TransactionListRow;

          if (row.kind === 'load-more') {
            return <LoadMoreButton batchSize={row.batchSize} onPress={handleLoadMore} />;
          }

          if (row.kind === 'date-group') {
            return (
              <ListEnterFade animateEnter={row.animateEnter} enterIndex={row.enterIndex}>
                <GroupedListSection standalone loose>
                  <TransactionDateSeparator
                    label={row.label}
                    lineColor={dividerColor}
                    first={row.id === firstDateGroupId}
                  />
                  <GroupedListCard>
                    {row.items.map((tx, index) => (
                      <GroupedListItem
                        key={tx.id}
                        isFirst={index === 0}
                        onPress={() => handleTransactionPress(tx)}
                        onLongPress={() => promptDeleteEconomic(tx)}
                        accessibilityHint="Mantenha pressionado para excluir"
                      >
                        <FinancialActivityRow
                          layout="grouped"
                          variant="economic"
                          item={tx}
                          showDateInMeta={false}
                          showLeadingIcon
                          interactive
                        />
                      </GroupedListItem>
                    ))}
                  </GroupedListCard>
                </GroupedListSection>
              </ListEnterFade>
            );
          }

          return null;
        }}
        ListEmptyComponent={
          isSkeleton ? null : transactions.length === 0 ? (
            <EmptyState
              icon="receipt-long"
              message="Nenhuma transação"
              subtitle='Toque em "+" para registrar uma transação.'
            />
          ) : null
        }
      />

      <FAB onPress={() => setSheetVisible(true)} />

      <NewTransactionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onCreated={() => {
          setLoadMoreBaseline(0);
          setListLimit(TRANSACTIONS_PAGE_INITIAL);
          const next = loadTransactionsTabCache(TRANSACTIONS_PAGE_INITIAL);
          setTabCache('transactions', next);
          setTransactions(next.transactions);
          setTransactionsTotal(next.transactionsTotal);
          setHasUpcoming(next.hasUpcoming);
        }}
      />

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={refresh}
      />
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.background },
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
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCardTitle: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  loadMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
    marginTop: spacing.xs,
  },
  loadMoreText: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
