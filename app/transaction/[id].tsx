import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { SurfaceCard } from '@/components/SurfaceCard';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { getTransaction } from '@/services/transactions';

export default function TransactionDetailsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ScreenBackdrop } = useGlassScreen();

  const txnId = Number(id);
  const txn = useMemo(() => {
    if (!Number.isFinite(txnId)) return null;
    return getTransaction(txnId);
  }, [txnId]);

  if (!txn) {
    return (
      <SafeAreaView style={styles.safe}>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <View style={styles.content}>
          <EmptyState
            icon="receipt-long"
            message="Transação não encontrada"
            subtitle="Volte e tente novamente."
          />
          <Button label="Voltar" onPress={() => router.back()} variant="ghost" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{txn.description}</Text>
          <Text
            style={[
              styles.amount,
              { color: txn.type === 'income' ? colors.income : colors.expense },
            ]}
          >
            {txn.type === 'income' ? '+' : '-'}
            {formatCurrency(txn.amount)}
          </Text>
          <Text style={styles.meta}>{formatDateTime(txn.createdAt)}</Text>
        </View>

        <SurfaceCard style={styles.card}>
          <Row label="Conta" value={txn.accountName ?? `#${txn.accountId}`} />
          <Row label="Tipo" value={txn.transactionType} />
          {txn.categoryName ? <Row label="Categoria" value={txn.categoryName} /> : null}
          {txn.incomeType ? <Row label="Renda" value={txn.incomeType} /> : null}
          {txn.investmentName ? (
            <Row label="Investimento" value={txn.investmentName} />
          ) : null}
          <Row
            label="Afeta analytics"
            value={txn.affectsAnalytics ? 'Sim' : 'Não'}
          />
        </SurfaceCard>

        <Text style={styles.hint}>
          Esta é uma tela de detalhe somente leitura (edição completa vem depois).
        </Text>
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  header: { gap: spacing.xs, marginTop: spacing.sm },
  title: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  amount: { fontSize: font.xxl, fontWeight: '800', letterSpacing: -0.5 },
  meta: { color: c.textSubtle, fontSize: font.sm },
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radius.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  rowLabel: { color: c.textMuted, fontSize: font.sm },
  rowValue: { color: c.text, fontSize: font.sm, fontWeight: '600' },
  hint: { color: c.textSubtle, fontSize: font.sm },
});
}



