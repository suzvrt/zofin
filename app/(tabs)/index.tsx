import React, { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { colors, font, spacing } from '@/constants/theme';
import { getTotalBalance } from '@/services/accounts';
import { getDashboard } from '@/services/investments';
import { getTransactions } from '@/services/transactions';
import { Transaction } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

export default function HomeScreen() {
  const [balance, setBalance] = useState(0);
  const [invested, setInvested] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const load = useCallback(() => {
    setBalance(getTotalBalance());
    setInvested(getDashboard().totalInvested);
    setTransactions(getTransactions(10));
  }, []);

  useFocusEffect(load);

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={transactions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Text style={styles.greeting}>Visão geral</Text>

            <Card style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Saldo disponível</Text>
              <Text
                style={[
                  styles.balanceValue,
                  { color: balance >= 0 ? colors.income : colors.expense },
                ]}
              >
                {formatCurrency(balance)}
              </Text>
              {invested > 0 && (
                <Text style={styles.investedHint}>
                  Patrimônio investido: {formatCurrency(invested)} · ver aba Invest.
                </Text>
              )}
            </Card>

            <Text style={styles.sectionTitle}>Transações recentes</Text>
          </>
        }
        renderItem={({ item }) => <TransactionRow item={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-long"
            message="Sem transações"
            subtitle="Adicione contas e transações para começar."
          />
        }
      />
    </SafeAreaView>
  );
}

function TransactionRow({ item }: { item: Transaction }) {
  const isIncome = item.type === 'income';
  return (
    <Card style={styles.txRow}>
      <View
        style={[
          styles.txIcon,
          { backgroundColor: isIncome ? `${colors.income}22` : `${colors.expense}22` },
        ]}
      >
        <MaterialIcons
          name={isIncome ? 'arrow-downward' : 'arrow-upward'}
          size={18}
          color={isIncome ? colors.income : colors.expense}
        />
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txDesc} numberOfLines={1}>
          {item.description}
        </Text>
        <Text style={styles.txMeta}>
          {item.accountName} · {formatDate(item.createdAt)}
        </Text>
      </View>
      <Text
        style={[
          styles.txAmount,
          { color: isIncome ? colors.income : colors.expense },
        ]}
      >
        {isIncome ? '+' : '-'} {formatCurrency(item.amount)}
      </Text>
    </Card>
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
  greeting: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  balanceCard: {
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  balanceLabel: {
    color: colors.textMuted,
    fontSize: font.md,
  },
  balanceValue: {
    fontSize: font.xxxl,
    fontWeight: '700',
    letterSpacing: -1,
  },
  investedHint: {
    color: colors.textMuted,
    fontSize: font.sm,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  separator: {
    height: spacing.sm,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: {
    flex: 1,
    gap: 2,
  },
  txDesc: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '500',
  },
  txMeta: {
    color: colors.textMuted,
    fontSize: font.sm,
  },
  txAmount: {
    fontSize: font.md,
    fontWeight: '600',
  },
});
