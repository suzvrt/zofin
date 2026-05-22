import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { EmptyState } from '@/components/EmptyState';
import {
  TabListSkeletonHeader,
  TabListSkeletonRow,
  skeletonListKeys,
} from '@/components/Skeleton';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import {
  loadTransactionsTabCache,
  type TransactionsTabCache,
} from '@/services/tab-prefetch';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { FAB } from '@/components/FAB';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { tabScreenTitleBlock } from '@/constants/tab-screen-layout';
import { colors, font, spacing } from '@/constants/theme';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useTabScreenLayout } from '@/hooks/useTabScreenLayout';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import type { EconomicTransaction } from '@/types';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';

export default function TransactionsScreen() {
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useTabScreenLayout({ listGap: true });
  const initial = getTabCache<TransactionsTabCache>('transactions');
  const [transactions, setTransactions] = useState<EconomicTransaction[]>(
    initial?.transactions ?? []
  );
  const [sheetVisible, setSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const refresh = useCallback(() => {
    const next = loadTransactionsTabCache();
    setTabCache('transactions', next);
    setTransactions(next.transactions);
  }, []);

  const { showPlaceholder } = useTabScreenFocus('transactions', refresh);
  const isSkeleton = showPlaceholder && transactions.length === 0;
  const listData = isSkeleton ? skeletonListKeys(5) : transactions;

  const { promptDeleteEconomic } = useTransactionDelete(refresh);

  return (
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={[tabLayout.listStyle, listStyle]}
        data={listData}
        keyExtractor={(item) => (isSkeleton ? item : (item as EconomicTransaction).id)}
        contentContainerStyle={tabLayout.contentContainerStyle}
        {...tabLayout.flatListProps}
        ListHeaderComponent={
          isSkeleton ? (
            <TabListSkeletonHeader variant="transactions" />
          ) : (
            <Text style={styles.screenTitle}>Transações</Text>
          )
        }
        renderItem={({ item }) => {
          if (isSkeleton) return <TabListSkeletonRow variant="list" />;
          const tx = item as EconomicTransaction;
          const target = economicTransactionToCategorizeTarget(tx);
          return (
            <FinancialActivityRow
              variant="economic"
              item={tx}
              onPress={
                target && canCategorizeTransactionType(tx.transactionType)
                  ? () => setCategorizeTarget(target)
                  : undefined
              }
              onLongPress={() => promptDeleteEconomic(tx)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          isSkeleton ? null : (
            <EmptyState
              icon="receipt-long"
              message="Nenhuma transação"
              subtitle='Toque em "+" para registrar uma transação.'
            />
          )
        }
      />

      <FAB onPress={() => setSheetVisible(true)} />

      <NewTransactionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onCreated={refresh}
      />

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={refresh}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screenTitle: {
    ...tabScreenTitleBlock,
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
  },
});
