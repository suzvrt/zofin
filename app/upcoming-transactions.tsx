import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { EmptyState } from '@/components/EmptyState';
import { ForecastRow } from '@/components/forecasting/ForecastRow';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { LoadMoreRow } from '@/components/list/LoadMoreRow';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { TransactionDateSeparator } from '@/components/TransactionDateSeparator';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { LIST_PAGE_INITIAL, LIST_PAGE_MORE } from '@/constants/list-pagination';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { MAX_PROJECTION_HORIZON_DAYS } from '@/services/forecasting/horizon';
import { cancelFutureTransaction } from '@/services/forecasting';
import {
  getUpcomingLedgerEntries,
  getUpcomingLedgerTotalCount,
  type UpcomingLedgerEntry,
} from '@/services/financial';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';
import {
  buildUpcomingListWithDateSections,
  type UpcomingListItem,
} from '@/utils/transaction-list-sections';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import type { FutureTransactionOccurrence } from '@/types/forecasting';
import { haptic } from '@/utils/haptics';

const UPCOMING_HORIZON_DAYS = 90;

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

export default function UpcomingTransactionsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { confirm } = useConfirmDialog();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [entries, setEntries] = useState<UpcomingLedgerEntry[]>([]);
  const [entriesTotal, setEntriesTotal] = useState(0);
  const [listLimit, setListLimit] = useState(LIST_PAGE_INITIAL);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback((limit: number) => {
    setEntries(
      getUpcomingLedgerEntries({
        limit,
        horizonDays: UPCOMING_HORIZON_DAYS,
      })
    );
    setEntriesTotal(getUpcomingLedgerTotalCount(UPCOMING_HORIZON_DAYS));
  }, []);

  useFocusEffect(
    useCallback(() => {
      setListLimit(LIST_PAGE_INITIAL);
      load(LIST_PAGE_INITIAL);
    }, [load])
  );

  const refresh = useCallback(() => {
    load(listLimit);
  }, [load, listLimit]);

  const { promptDeleteEconomic } = useTransactionDelete(refresh);

  const canLoadMore = entries.length < entriesTotal;
  const loadMoreBatch = useMemo(
    () => Math.min(LIST_PAGE_MORE, entriesTotal - entries.length),
    [entries.length, entriesTotal]
  );

  const listItems = useMemo(
    () =>
      buildUpcomingListWithDateSections(entries, {
        loadMoreBatch: canLoadMore ? loadMoreBatch : undefined,
      }),
    [entries, canLoadMore, loadMoreBatch]
  );

  const horizonMonths = Math.round(MAX_PROJECTION_HORIZON_DAYS / 30);

  const handleLoadMore = useCallback(() => {
    const nextLimit = listLimit + LIST_PAGE_MORE;
    if (nextLimit <= listLimit || entries.length >= entriesTotal) return;
    haptic.light();
    animateListLayout();
    setListLimit(nextLimit);
    load(nextLimit);
  }, [listLimit, entries.length, entriesTotal, load]);

  function confirmDeleteProjection(item: FutureTransactionOccurrence) {
    if (item.source !== 'future_transaction') return;
    confirm({
      title: 'Remover projeção',
      message: `Remover "${item.description}"?`,
      confirmLabel: 'Remover',
      destructive: true,
      onConfirm: () => {
        cancelFutureTransaction(item.sourceId);
        setListLimit(LIST_PAGE_INITIAL);
        load(LIST_PAGE_INITIAL);
      },
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Lançamentos futuros' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={listItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          ListHeaderComponent={
            <Text style={styles.disclaimer}>
              Parcelas do cartão e projeções que ainda não entraram no extrato. Horizonte
              de até {horizonMonths} meses.
            </Text>
          }
          renderItem={({ item }) => {
            if (item.kind === 'load-more') {
              return <LoadMoreRow batchSize={item.batchSize} onPress={handleLoadMore} />;
            }

            if (item.kind === 'date') {
              return (
                <TransactionDateSeparator label={item.label} lineColor={dividerColor} />
              );
            }

            const { entry } = item;
            if (entry.kind === 'credit') {
              const tx = entry.item;
              const target = economicTransactionToCategorizeTarget(tx);
              return (
                <View style={styles.row}>
                  <FinancialActivityRow
                    variant="economic"
                    item={tx}
                    showDateInMeta={false}
                    onPress={
                      target && canCategorizeTransactionType(tx.transactionType)
                        ? () => setCategorizeTarget(target)
                        : undefined
                    }
                    onLongPress={() => promptDeleteEconomic(tx)}
                  />
                </View>
              );
            }

            const projection = entry.item;
            const canDelete = projection.source === 'future_transaction';
            return (
              <View style={styles.row}>
                {canDelete ? (
                  <Pressable
                    onLongPress={() => confirmDeleteProjection(projection)}
                    delayLongPress={400}
                  >
                    <ForecastRow item={projection} />
                  </Pressable>
                ) : (
                  <ForecastRow item={projection} />
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="event"
              message="Nenhum lançamento futuro"
              subtitle="Parcelas futuras do cartão e projeções aparecem aqui quando existirem."
            />
          }
          ListFooterComponent={
            entries.length > 0 ? (
              <Pressable
                style={styles.footerLink}
                onPress={() => router.push('/cashflow')}
                accessibilityRole="button"
              >
                <Text style={styles.footerLinkText}>Fluxo projetado e cenários</Text>
                <MaterialIcons name="chevron-right" size={20} color={colors.primary} />
              </Pressable>
            ) : null
          }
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

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  disclaimer: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  row: {
    marginBottom: spacing.sm,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
    marginTop: spacing.sm,
  },
  footerLinkText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
}

