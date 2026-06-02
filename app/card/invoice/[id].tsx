import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import { useNavigation } from '@react-navigation/native';
import { useLayoutEffect } from 'react';
import { MaterialIcons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { Button } from '@/components/Button';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { PressableCard } from '@/components/PressableCard';
import { EmptyState } from '@/components/EmptyState';
import { LoadMoreRow } from '@/components/list/LoadMoreRow';
import { LIST_PAGE_INITIAL, LIST_PAGE_MORE } from '@/constants/list-pagination';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { haptic } from '@/utils/haptics';
import { useDeleteStatement } from '@/hooks/useDeleteStatement';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { getCreditCard } from '@/services/creditCards';
import {
  getCreditTransactionCountByInvoice,
  getCreditTransactionsByInvoice,
} from '@/services/creditTransactions';
import { getInvoice, getInvoiceStatusLabel } from '@/services/invoices';
import { payPayableItem } from '@/services/payables';
import { getStatementDeletePreview } from '@/services/statements';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { CreditTransaction, Invoice, InvoiceStatus } from '@/types';
import { formatCompetenceLabel } from '@/utils/billing';
import { formatCurrency, formatDate, formatFullDate } from '@/utils/format';

/** Volta ao cartão com animação de pop quando aberto via importação. */
export const options = {
  animationTypeForReplace: 'pop' as const,
};

type InvoicePurchaseRow =
  | { kind: 'purchase'; id: string; item: CreditTransaction }
  | { kind: 'load-more'; id: 'invoice-purchases-load-more'; batchSize: number };

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

export default function InvoiceDetailScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const { id, cardId } = useLocalSearchParams<{ id: string; cardId?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const invoiceId = Number(id);

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [purchases, setPurchases] = useState<CreditTransaction[]>([]);
  const [purchasesTotal, setPurchasesTotal] = useState(0);
  const [purchaseLimit, setPurchaseLimit] = useState(LIST_PAGE_INITIAL);
  const [cardName, setCardName] = useState('');

  const loadPurchases = useCallback(
    (limit: number) => {
      if (!invoiceId || isNaN(invoiceId)) return;
      setPurchases(getCreditTransactionsByInvoice(invoiceId, limit));
      setPurchasesTotal(getCreditTransactionCountByInvoice(invoiceId));
    },
    [invoiceId]
  );

  const load = useCallback(() => {
    if (!invoiceId || isNaN(invoiceId)) return;
    const inv = getInvoice(invoiceId);
    setInvoice(inv);
    loadPurchases(purchaseLimit);
    if (inv) {
      const card = getCreditCard(inv.creditCardId);
      setCardName(card?.name ?? '');
    }
  }, [invoiceId, purchaseLimit, loadPurchases]);

  useFocusEffect(
    useCallback(() => {
      setPurchaseLimit(LIST_PAGE_INITIAL);
      if (!invoiceId || isNaN(invoiceId)) return;
      const inv = getInvoice(invoiceId);
      setInvoice(inv);
      loadPurchases(LIST_PAGE_INITIAL);
      if (inv) {
        const card = getCreditCard(inv.creditCardId);
        setCardName(card?.name ?? '');
      }
    }, [invoiceId, loadPurchases])
  );

  const canLoadMore = purchases.length < purchasesTotal;
  const loadMoreBatch = useMemo(
    () => Math.min(LIST_PAGE_MORE, purchasesTotal - purchases.length),
    [purchases.length, purchasesTotal]
  );

  const listRows = useMemo((): InvoicePurchaseRow[] => {
    const rows: InvoicePurchaseRow[] = purchases.map((p) => ({
      kind: 'purchase',
      id: String(p.id),
      item: p,
    }));
    if (canLoadMore && loadMoreBatch > 0) {
      rows.push({
        kind: 'load-more',
        id: 'invoice-purchases-load-more',
        batchSize: loadMoreBatch,
      });
    }
    return rows;
  }, [purchases, canLoadMore, loadMoreBatch]);

  const handleLoadMore = useCallback(() => {
    const nextLimit = purchaseLimit + LIST_PAGE_MORE;
    if (nextLimit <= purchaseLimit || purchases.length >= purchasesTotal) return;
    haptic.light();
    animateListLayout();
    setPurchaseLimit(nextLimit);
    loadPurchases(nextLimit);
  }, [purchaseLimit, purchases.length, purchasesTotal, loadPurchases]);

  const goBack = useCallback(() => {
    if (cardId) {
      router.replace(`/card/${cardId}`);
    } else {
      router.back();
    }
  }, [cardId, router]);

  const { promptDeleteStatement } = useDeleteStatement(goBack);
  const { promptDeleteCredit } = useTransactionDelete(load);
  const { confirm, alert } = useConfirmDialog();

  const deletePreview = invoice
    ? getStatementDeletePreview(invoice.id)
    : null;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: invoice ? formatCompetenceLabel(invoice.competence) : 'Fatura',
      headerBackVisible: !cardId,
      headerLeft: cardId
        ? () => (
            <StackHeaderButton
              edge="leading"
              icon="arrow-back"
              iconColor={colors.text}
              onPress={goBack}
            />
          )
        : undefined,
      headerRight: invoice
        ? () => (
            <StackHeaderButton
              edge="trailing"
              icon="delete-outline"
              iconColor={colors.expense}
              onPress={() => promptDeleteStatement(invoice.id)}
              accessibilityLabel="Excluir fatura"
            />
          )
        : undefined,
    });
  }, [navigation, invoice, cardId, goBack, promptDeleteStatement]);

  function handlePay() {
    if (!invoice) return;
    const status = invoice.displayStatus ?? invoice.status;
    if (status === 'paid') return;

    confirm({
      title: 'Pagar fatura',
      message: `Confirmar pagamento de ${formatCurrency(invoice.totalAmount ?? 0)}?`,
      confirmLabel: 'Pagar',
      onConfirm: () => {
        try {
          payPayableItem('credit_card_invoice', invoice.id);
          load();
        } catch (e) {
          alert({
            title: 'Erro',
            message: e instanceof Error ? e.message : 'Não foi possível pagar.',
            variant: 'error',
          });
        }
      },
    });
  }

  if (!invoice) {
    return (
      <>
        <Stack.Screen options={{ title: 'Fatura' }} />
        <ScreenContainer>
          <EmptyState icon="receipt-long" message="Fatura não encontrada" />
        </ScreenContainer>
      </>
    );
  }

  const status = (invoice.displayStatus ?? invoice.status) as InvoiceStatus;
  const canDelete = deletePreview?.canDelete ?? false;
  const hasPurchases = purchases.length > 0;

  return (
    <>
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={listRows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        updateCellsBatchingPeriod={50}
        ListHeaderComponent={
          <>
            <SurfaceCard variant="elevated" style={styles.summary}>
              {cardName ? (
                <Text style={styles.cardName}>{cardName}</Text>
              ) : null}
              <SummaryRow label="Competência" value={formatCompetenceLabel(invoice.competence)} />
              <SummaryRow label="Vencimento" value={formatFullDate(invoice.dueDate)} />
              <SummaryRow label="Status" value={getInvoiceStatusLabel(status)} />
              <SummaryRow
                label="Total"
                value={formatCurrency(invoice.totalAmount ?? 0)}
                highlight
              />
            </SurfaceCard>

            {status !== 'paid' && (invoice.totalAmount ?? 0) > 0 && (
              <Button label="Pagar fatura" onPress={handlePay} style={styles.payBtn} />
            )}

            <Pressable
              style={[
                styles.deleteBtn,
                !canDelete && !hasPurchases && styles.deleteBtnMuted,
              ]}
              onPress={() => promptDeleteStatement(invoice.id)}
            >
              <MaterialIcons name="delete-outline" size={20} color={colors.expense} />
              <Text style={styles.deleteBtnLabel}>Excluir fatura</Text>
            </Pressable>
            {!canDelete && deletePreview?.blockReason && hasPurchases && (
              <Text style={styles.deleteHint}>{deletePreview.blockReason}</Text>
            )}

            <Text style={styles.sectionTitle}>Compras nesta fatura</Text>
          </>
        }
        renderItem={({ item }) => {
          if (item.kind === 'load-more') {
            return <LoadMoreRow batchSize={item.batchSize} onPress={handleLoadMore} />;
          }
          return (
            <PurchaseRow
              item={item.item}
              onLongPress={() => promptDeleteCredit(item.item)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <Text style={styles.emptyHint}>Nenhuma compra nesta fatura.</Text>
        }
      />
      </ScreenContainer>
    </>
  );
}

function SummaryRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, highlight && styles.summaryHighlight]}>
        {value}
      </Text>
    </View>
  );
}

function PurchaseRow({
  item,
  onLongPress,
}: {
  item: CreditTransaction;
  onLongPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const parcelLabel =
    item.totalInstallments > 1
      ? `${item.installmentNumber}/${item.totalInstallments}`
      : 'à vista';

  return (
    <PressableCard
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityHint="Mantenha pressionado para excluir"
    >
      <SurfaceCard style={styles.purchaseRow}>
        <View style={styles.purchaseInfo}>
          <Text style={styles.purchaseDesc} numberOfLines={1}>
            {item.description}
          </Text>
          <Text style={styles.purchaseMeta}>
            {[parcelLabel, formatDate(item.purchaseDate)].join(' · ')}
          </Text>
        </View>
        <Text style={styles.purchaseAmount}>{formatCurrency(item.amount)}</Text>
      </SurfaceCard>
    </PressableCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  cardName: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  summary: { gap: spacing.sm, marginBottom: spacing.md },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { color: c.textMuted, fontSize: font.sm },
  summaryValue: { color: c.text, fontSize: font.md, fontWeight: '500' },
  summaryHighlight: { fontWeight: '700', fontSize: font.lg },
  importHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    marginTop: spacing.xs,
  },
  payBtn: { marginBottom: spacing.sm },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: `${c.expense}55`,
  },
  deleteBtnMuted: { opacity: 0.7 },
  deleteBtnLabel: {
    color: c.expense,
    fontSize: font.sm,
    fontWeight: '600',
  },
  deleteHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    textAlign: 'center',
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  sectionTitle: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  emptyHint: { color: c.textSubtle, fontSize: font.sm },
  purchaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  purchaseInfo: { flex: 1, gap: 2 },
  purchaseDesc: { color: c.text, fontSize: font.md, fontWeight: '500' },
  purchaseMeta: { color: c.textMuted, fontSize: font.sm },
  purchaseAmount: { color: c.expense, fontSize: font.md, fontWeight: '600' },
});
}


