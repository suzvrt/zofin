import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { EmptyState } from '@/components/EmptyState';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { FAB } from '@/components/FAB';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { colors, font, spacing } from '@/constants/theme';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { getEconomicTransactions } from '@/services/financial';
import type { EconomicTransaction } from '@/types';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';

const LIST_LIMIT = 80;

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<EconomicTransaction[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback(() => {
    setTransactions(getEconomicTransactions().slice(0, LIST_LIMIT));
  }, []);

  useFocusEffect(load);

  const { promptDeleteEconomic } = useTransactionDelete(load);

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<Text style={styles.screenTitle}>Transações</Text>}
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
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-long"
            message="Nenhuma transação"
            subtitle='Toque em "+" para registrar uma transação.'
          />
        }
      />

      <FAB onPress={() => setSheetVisible(true)} />

      <NewTransactionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onCreated={load}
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
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 100, gap: spacing.sm },
  screenTitle: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
});
