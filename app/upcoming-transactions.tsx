import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { EmptyState } from '@/components/EmptyState';
import { ForecastRow } from '@/components/forecasting/ForecastRow';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { TransactionDateSeparator } from '@/components/TransactionDateSeparator';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { colors, font, spacing } from '@/constants/theme';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { MAX_PROJECTION_HORIZON_DAYS } from '@/services/forecasting/horizon';
import { cancelFutureTransaction } from '@/services/forecasting';
import type { UpcomingLedgerEntry } from '@/services/financial';
import { loadUpcomingLedgerPreview } from '@/services/tab-prefetch';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';
import {
  buildUpcomingListWithDateSections,
  type UpcomingListItem,
} from '@/utils/transaction-list-sections';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import type { FutureTransactionOccurrence } from '@/types/forecasting';

export default function UpcomingTransactionsScreen() {
  const router = useRouter();
  const { confirm } = useConfirmDialog();
  const { listStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [entries, setEntries] = useState<UpcomingLedgerEntry[]>([]);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback(() => {
    setEntries(loadUpcomingLedgerPreview());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = useCallback(() => {
    load();
  }, [load]);

  const { promptDeleteEconomic } = useTransactionDelete(refresh);

  const listItems = useMemo(
    () => buildUpcomingListWithDateSections(entries),
    [entries]
  );

  const horizonMonths = Math.round(MAX_PROJECTION_HORIZON_DAYS / 30);

  function confirmDeleteProjection(item: FutureTransactionOccurrence) {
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
      <Stack.Screen options={{ title: 'Lançamentos futuros' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={listItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <Text style={styles.disclaimer}>
              Parcelas do cartão e projeções que ainda não entraram no extrato. Horizonte
              de até {horizonMonths} meses.
            </Text>
          }
          renderItem={({ item }) => {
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
          ItemSeparatorComponent={() => null}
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

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  disclaimer: {
    color: colors.textSubtle,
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
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
