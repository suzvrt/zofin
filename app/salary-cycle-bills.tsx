import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { CycleBillRow } from '@/components/salary-cycle/CycleBillRow';
import { colors, font, spacing } from '@/constants/theme';
import { syncPayables } from '@/services/payable-sync';
import { getSalaryCycleDashboard } from '@/services/salary-cycle';
import type { PayableItem } from '@/types/payables';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';
import { formatCurrency, formatFullDate } from '@/utils/format';

function pendingSummaryLabel(count: number): string {
  if (count === 1) return '1 pendente';
  return `${count} pendentes`;
}

export default function SalaryCycleBillsScreen() {
  const router = useRouter();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const [dashboard, setDashboard] = useState<SalaryCycleDashboard>(() =>
    getSalaryCycleDashboard()
  );

  const load = useCallback(() => {
    void syncPayables().then(() => {
      setDashboard(getSalaryCycleDashboard());
    });
  }, []);

  useFocusEffect(load);

  const pending = useMemo(
    () => dashboard.obligationsUntilNextPay.filter((b) => b.status !== 'paid'),
    [dashboard.obligationsUntilNextPay]
  );
  const paid = useMemo(
    () => dashboard.obligationsUntilNextPay.filter((b) => b.status === 'paid'),
    [dashboard.obligationsUntilNextPay]
  );

  const sections = useMemo(() => {
    const items: { key: string; type: 'header' | 'bill'; title?: string; bill?: PayableItem }[] =
      [];
    if (pending.length > 0) {
      items.push({ key: 'h-pending', type: 'header', title: 'Pendentes' });
      for (const bill of pending) {
        items.push({ key: bill.id, type: 'bill', bill });
      }
    }
    if (paid.length > 0) {
      items.push({ key: 'h-paid', type: 'header', title: 'Pagas' });
      for (const bill of paid) {
        items.push({ key: bill.id, type: 'bill', bill });
      }
    }
    return items;
  }, [pending, paid]);

  const nextPayLabel =
    dashboard.cycle != null
      ? formatFullDate(dashboard.cycle.nextPayDate)
      : null;

  return (
    <>
      <Stack.Screen options={{ title: 'Contas do ciclo' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          dashboard.configured && dashboard.cycle ? (
            <>
              {nextPayLabel && (
                <Text style={styles.subtitle}>
                  Vencimento antes de {nextPayLabel}
                </Text>
              )}
              <SurfaceCard variant="elevated" style={styles.summaryCard}>
                <Text style={styles.summaryValue}>
                  {pendingSummaryLabel(dashboard.pendingObligationsCount)}
                  <Text style={styles.summaryDot}> • </Text>
                  {formatCurrency(dashboard.pendingObligationsTotal)}
                </Text>
                <Text style={styles.summaryHint}>
                  {dashboard.obligationsUntilNextPay.length} conta
                  {dashboard.obligationsUntilNextPay.length !== 1 ? 's' : ''} no período
                </Text>
              </SurfaceCard>
            </>
          ) : (
            <EmptyState
              icon="calendar-today"
              message="Ciclo salarial não configurado"
              subtitle="Configure o dia do recebimento na Home."
            />
          )
        }
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return <Text style={styles.sectionTitle}>{item.title}</Text>;
          }
          if (!item.bill) return null;
          return (
            <SurfaceCard style={styles.rowCard}>
              <CycleBillRow
                item={item.bill}
                onPress={() => router.push('/(tabs)/bills')}
              />
            </SurfaceCard>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          dashboard.configured ? (
            <EmptyState
              icon="check-circle"
              message="Nenhuma conta neste período"
              subtitle="Obrigações com vencimento antes do próximo salário aparecerão aqui."
            />
          ) : null
        }
      />
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  summaryCard: {
    padding: spacing.md,
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  summaryValue: {
    color: colors.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  summaryDot: {
    color: colors.textMuted,
    fontWeight: '400',
  },
  summaryHint: { color: colors.textSubtle, fontSize: font.sm },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  rowCard: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  separator: { height: spacing.sm },
});
