import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListRow } from '@/components/list/GroupedListRow';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { colors, font, radius, spacing } from '@/constants/theme';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { getYieldLastUpdateLabel } from '@/services/financial-pending';
import {
  getAccountDetails,
  getRecentAccountTransactions,
} from '@/services/account-details';
import { haptic } from '@/utils/haptics';

export default function AccountDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();

  const accountId = Number(id);
  const data = useMemo(() => {
    if (!Number.isFinite(accountId)) return null;
    try {
      const details = getAccountDetails(accountId);
      const tx = getRecentAccountTransactions(accountId, 25);
      return { ...details, tx };
    } catch {
      return null;
    }
  }, [accountId]);

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <View style={styles.content}>
          <EmptyState
            icon="account-balance-wallet"
            message="Conta não encontrada"
            subtitle="Volte e tente novamente."
          />
          <Button label="Voltar" onPress={() => router.back()} variant="ghost" />
        </View>
      </SafeAreaView>
    );
  }

  const { account, lastYieldUpdateAt, tx } = data;
  const lastLabel =
    account.accountType === 'yield_account'
      ? getYieldLastUpdateLabel({ lastUpdateAt: lastYieldUpdateAt }).label
      : null;

  return (
    <SafeAreaView style={styles.safe}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <ScrollView style={scrollStyle} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{account.name}</Text>
            <Pressable
              style={styles.iconBtn}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/accounts',
                  params: { edit: String(account.id) },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Editar conta"
            >
              <MaterialIcons name="edit" size={18} color={colors.primary} />
            </Pressable>
          </View>
          <Text style={styles.value}>{formatCurrency(account.currentBalance)}</Text>
          <Text style={styles.subtitle}>
            {account.accountType === 'yield_account' ? 'Conta remunerada' : 'Conta'}
          </Text>
          {lastLabel ? <Text style={styles.lastUpdate}>{lastLabel}</Text> : null}
        </View>

        <SurfaceCard style={styles.summary}>
          <Row label="Saldo inicial" value={formatCurrency(account.initialBalance)} />
          {account.accountType === 'yield_account' ? (
            <Row
              label="Rendimento est. mensal"
              value={
                (account.estimatedMonthlyYield ?? 0) > 0
                  ? formatCurrency(account.estimatedMonthlyYield!)
                  : '—'
              }
            />
          ) : null}
        </SurfaceCard>

        <View style={styles.actionsRow}>
          {account.accountType === 'yield_account' ? (
            <Button
              label="Ver pendências"
              onPress={() => router.push('/financial-pending')}
            />
          ) : null}
        </View>

        <GroupedListSection standalone>
          <ListSectionHeader title="Transações recentes" />
          {tx.length === 0 ? (
            <EmptyState
              icon="receipt-long"
              message="Sem transações"
              subtitle="As movimentações desta conta aparecem aqui."
            />
          ) : (
            <GroupedListCard>
              {tx.map((item, index) => (
                <GroupedListItem
                  key={item.id}
                  isFirst={index === 0}
                  onPress={() => {
                    haptic.select();
                    router.push(`/transaction/${item.id}`);
                  }}
                >
                  <GroupedListRow
                    showLeadingIcon={false}
                    interactive
                    title={item.description}
                    meta={formatDateTime(item.createdAt)}
                    amount={`${item.type === 'income' ? '+' : '-'}${formatCurrency(item.amount)}`}
                    amountColor={
                      item.type === 'income' ? colors.income : colors.expense
                    }
                  />
                </GroupedListItem>
              ))}
            </GroupedListCard>
          )}
        </GroupedListSection>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  header: { gap: spacing.xs, marginTop: 0, marginBottom: spacing.sm },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  value: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: { color: colors.textMuted, fontSize: font.sm },
  lastUpdate: { color: colors.textSubtle, fontSize: font.sm },
  summary: { padding: spacing.md, gap: spacing.sm, borderRadius: radius.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  rowLabel: { color: colors.textMuted, fontSize: font.sm },
  rowValue: { color: colors.text, fontSize: font.sm, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
