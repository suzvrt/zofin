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
import Swipeable from 'react-native-gesture-handler/Swipeable';

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { FAB } from '@/components/FAB';
import { LoadMoreRow } from '@/components/list/LoadMoreRow';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListRow } from '@/components/list/GroupedListRow';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { TransactionDateSeparator } from '@/components/TransactionDateSeparator';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { LIST_PAGE_INITIAL, LIST_PAGE_MORE } from '@/constants/list-pagination';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getCreditCard } from '@/services/creditCards';
import {
  getInvoicesByCard,
  getInvoiceStatusLabel,
  syncClosedInvoices,
} from '@/services/invoices';
import { payPayableItem } from '@/services/payables';
import {
  getCreditTransactionCountByCard,
  getCreditTransactionsByCard,
} from '@/services/creditTransactions';
import { haptic } from '@/utils/haptics';
import { useDeleteStatement } from '@/hooks/useDeleteStatement';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { CreditCard, CreditTransaction, Invoice, InvoiceStatus } from '@/types';
import { formatCompetenceLabel } from '@/utils/billing';
import { creditTransactionToCategorizeTarget } from '@/utils/categorization';
import { formatCurrency, formatDate } from '@/utils/format';

type PurchasePeriodPreset = 'last_7_days' | 'last_30_days' | 'last_90_days' | 'all';

type CardPurchaseListRow =
  | { kind: 'purchase-group'; id: 'card-purchases'; groups: { date: string; items: CreditTransaction[] }[] }
  | { kind: 'load-more'; id: 'card-purchases-load-more'; batchSize: number };

const PERIOD_FILTERS: { id: PurchasePeriodPreset; label: string }[] = [
  { id: 'last_7_days', label: '7d' },
  { id: 'last_30_days', label: '30d' },
  { id: 'last_90_days', label: '90d' },
  { id: 'all', label: 'Tudo' },
];

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

export default function CardDetailScreen() {
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const cardId = Number(id);

  const [card, setCard] = useState<CreditCard | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchases, setPurchases] = useState<CreditTransaction[]>([]);
  const [purchasesTotal, setPurchasesTotal] = useState(0);
  const [purchaseLimit, setPurchaseLimit] = useState(8);
  const [periodPreset, setPeriodPreset] = useState<PurchasePeriodPreset>('last_30_days');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const loadPurchases = useCallback(
    (limit: number) => {
      if (!cardId || isNaN(cardId)) return;
      setPurchases(getCreditTransactionsByCard(cardId, limit));
      setPurchasesTotal(getCreditTransactionCountByCard(cardId));
    },
    [cardId]
  );

  const load = useCallback(() => {
    if (!cardId || isNaN(cardId)) return;
    syncClosedInvoices(cardId);
    setCard(getCreditCard(cardId));
    setInvoices(getInvoicesByCard(cardId));
    loadPurchases(purchaseLimit);
  }, [cardId, purchaseLimit, loadPurchases]);

  useFocusEffect(
    useCallback(() => {
      setPurchaseLimit(8);
      if (!cardId || isNaN(cardId)) return;
      syncClosedInvoices(cardId);
      setCard(getCreditCard(cardId));
      setInvoices(getInvoicesByCard(cardId));
      loadPurchases(8);
    }, [cardId, loadPurchases])
  );

  const canLoadMorePurchases = purchases.length < purchasesTotal;
  const filteredPurchases = useMemo(() => {
    if (periodPreset === 'all') return purchases;

    const now = new Date();
    const days =
      periodPreset === 'last_7_days'
        ? 7
        : periodPreset === 'last_30_days'
          ? 30
          : 90;
    const start = new Date(now);
    start.setDate(now.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    return purchases.filter((item) => {
      const date = new Date(`${item.purchaseDate.slice(0, 10)}T12:00:00`);
      return date >= start;
    });
  }, [periodPreset, purchases]);

  const groupedPurchases = useMemo(() => {
    const byDate = new Map<string, CreditTransaction[]>();
    for (const purchase of filteredPurchases) {
      const key = purchase.purchaseDate.slice(0, 10);
      const list = byDate.get(key);
      if (list) {
        list.push(purchase);
      } else {
        byDate.set(key, [purchase]);
      }
    }
    return Array.from(byDate.entries())
      .sort((a, b) => (a[0] > b[0] ? -1 : 1))
      .map(([date, items]) => ({ date, items }));
  }, [filteredPurchases]);

  const purchaseMoreBatch = useMemo(
    () => Math.min(LIST_PAGE_MORE, purchasesTotal - purchases.length),
    [purchases.length, purchasesTotal]
  );

  const purchaseListRows = useMemo((): CardPurchaseListRow[] => {
    const rows: CardPurchaseListRow[] = [];
    if (groupedPurchases.length > 0) {
      rows.push({
        kind: 'purchase-group',
        id: 'card-purchases',
        groups: groupedPurchases,
      });
    }
    if (canLoadMorePurchases && purchaseMoreBatch > 0) {
      rows.push({
        kind: 'load-more',
        id: 'card-purchases-load-more',
        batchSize: purchaseMoreBatch,
      });
    }
    return rows;
  }, [groupedPurchases, canLoadMorePurchases, purchaseMoreBatch]);

  const handleLoadMorePurchases = useCallback(() => {
    const nextLimit = purchaseLimit + LIST_PAGE_MORE;
    if (nextLimit <= purchaseLimit || purchases.length >= purchasesTotal) return;
    haptic.light();
    animateListLayout();
    setPurchaseLimit(nextLimit);
    loadPurchases(nextLimit);
  }, [purchaseLimit, purchases.length, purchasesTotal, loadPurchases]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: card?.name ?? 'Cartão',
      headerRight: () =>
        card ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/(tabs)/cards',
                params: { edit: String(card.id) },
              })
            }
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Editar cartão"
          >
            <MaterialIcons name="edit" size={20} color={colors.primary} />
          </Pressable>
        ) : null,
    });
  }, [navigation, card, router]);

  const { promptDeleteCredit } = useTransactionDelete(load);
  const { promptDeleteStatement } = useDeleteStatement(load);
  const { confirm, alert } = useConfirmDialog();

  function handlePayInvoice(invoice: Invoice) {
    const status = invoice.displayStatus ?? invoice.status;
    if (status === 'paid') return;

    confirm({
      title: 'Pagar fatura',
      message: `Confirmar pagamento de ${formatCurrency(invoice.totalAmount ?? 0)}?\nSerá debitado da conta vinculada.`,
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

  if (!card) {
    return (
      <>
        <Stack.Screen options={{ title: 'Cartão' }} />
        <ScreenContainer>
          <EmptyState icon="credit-card" message="Cartão não encontrado" />
        </ScreenContainer>
      </>
    );
  }

  const accent = card.color ?? colors.primary;
  const used = card.usedLimit ?? 0;

  return (
    <>
      <Stack.Screen options={{ title: card.name }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={purchaseListRows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        updateCellsBatchingPeriod={50}
        ListHeaderComponent={
          <>
            <View style={[styles.hero, { borderColor: `${accent}44` }]}>
              <View style={[styles.heroAccent, { backgroundColor: accent }]} />
              <Text style={styles.heroLimit}>{formatCurrency(card.creditLimit)}</Text>
              <Text style={styles.heroSub}>
                Usado {formatCurrency(used)} · Conta {card.accountName}
              </Text>
              <Text style={styles.heroSub}>
                Fechamento dia {card.closingDay} · Vencimento dia {card.dueDay}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/card/import-csv',
                    params: { cardId: String(cardId), bank: 'xp' },
                  })
                }
              >
                <MaterialIcons name="upload-file" size={18} color={colors.primary} />
                <Text style={styles.actionBtnText}>Importar fatura CSV</Text>
              </Pressable>
            </View>

            <ListSectionHeader title="Faturas" />
            {invoices.length === 0 ? (
              <Text style={styles.emptyHint}>Nenhuma fatura ainda. Registre uma compra.</Text>
            ) : (
              <GroupedListCard style={styles.invoiceListCard}>
                {invoices.map((invoice, index) => (
                  <InvoiceSwipeRow
                    key={invoice.id}
                    invoice={invoice}
                    onPay={() => handlePayInvoice(invoice)}
                    onDelete={() => promptDeleteStatement(invoice.id)}
                  >
                    <GroupedListItem
                    isFirst={index === 0}
                    onPress={() =>
                      router.push({
                        pathname: '/card/invoice/[id]',
                        params: { id: String(invoice.id), cardId: String(cardId) },
                      })
                    }
                    onLongPress={() => promptDeleteStatement(invoice.id)}
                    accessibilityHint="Mantenha pressionado para excluir a fatura"
                  >
                    <InvoiceGroupedRow
                      invoice={invoice}
                    />
                  </GroupedListItem>
                  </InvoiceSwipeRow>
                ))}
              </GroupedListCard>
            )}
            {filteredPurchases.length === 0 ? (
              <Text style={styles.emptyHint}>Nenhuma compra registrada.</Text>
            ) : null}
          </>
        }
        renderItem={({ item }) => {
          if (item.kind === 'load-more') {
            return <LoadMoreRow batchSize={item.batchSize} onPress={handleLoadMorePurchases} />;
          }

          return (
            <GroupedListSection standalone>
              <ListSectionHeader title="Compras e parcelas" />
              <View style={styles.periodRow}>
                {PERIOD_FILTERS.map((filter) => (
                  <Pressable
                    key={filter.id}
                    onPress={() => setPeriodPreset(filter.id)}
                    style={[
                      styles.periodChip,
                      periodPreset === filter.id && styles.periodChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.periodChipLabel,
                        periodPreset === filter.id && styles.periodChipLabelActive,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {item.groups.map((group, groupIndex) => (
                <View key={group.date} style={styles.purchaseGroupGap}>
                  <TransactionDateSeparator
                    label={formatDate(group.date)}
                    lineColor={colors.border}
                    first={groupIndex === 0}
                  />
                  <GroupedListCard>
                    {group.items.map((purchase, index) => (
                      <GroupedListItem
                        key={purchase.id}
                        isFirst={index === 0}
                        onPress={() =>
                          setCategorizeTarget(creditTransactionToCategorizeTarget(purchase))
                        }
                        onLongPress={() => promptDeleteCredit(purchase)}
                        accessibilityHint="Mantenha pressionado para excluir"
                      >
                        <CreditPurchaseGroupedRow item={purchase} />
                      </GroupedListItem>
                    ))}
                  </GroupedListCard>
                </View>
              ))}
            </GroupedListSection>
          );
        }}
        ItemSeparatorComponent={() => null}
      />

      <FAB onPress={() => setSheetVisible(true)} />

      <NewTransactionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onCreated={() => {
          setPurchaseLimit(8);
          if (!cardId || isNaN(cardId)) return;
          syncClosedInvoices(cardId);
          setCard(getCreditCard(cardId));
          setInvoices(getInvoicesByCard(cardId));
          loadPurchases(8);
        }}
        preset={{ creditCardId: cardId, lockCredit: true }}
      />

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={load}
      />
      </ScreenContainer>
    </>
  );
}

function InvoiceGroupedRow({
  invoice,
}: {
  invoice: Invoice;
}) {
  const status = (invoice.displayStatus ?? invoice.status) as InvoiceStatus;
  const statusColor =
    status === 'paid'
      ? colors.income
      : status === 'closed'
        ? colors.expense
        : colors.primary;
  const statusLabel = getInvoiceStatusLabel(status);
  const meta = `Comp. ${invoice.competence} · Vence ${formatDate(invoice.dueDate)}`;

  return (
    <GroupedListRow
      showLeadingIcon
      interactive
      leadingIcon={<MaterialIcons name="receipt-long" size={16} color={statusColor} />}
      title={formatCompetenceLabel(invoice.competence)}
      meta={meta}
      subtitle={statusLabel}
      amount={formatCurrency(invoice.totalAmount ?? 0)}
      amountColor={statusColor}
    />
  );
}

function InvoiceSwipeRow({
  invoice,
  onPay,
  onDelete,
  children,
}: {
  invoice: Invoice;
  onPay: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const status = (invoice.displayStatus ?? invoice.status) as InvoiceStatus;
  const canPay = status !== 'paid' && (invoice.totalAmount ?? 0) > 0;

  return (
    <Swipeable
      renderRightActions={() =>
        canPay ? (
          <View style={styles.swipeActionsRow}>
            <Pressable style={styles.swipeDelete} onPress={onDelete}>
              <MaterialIcons name="delete-outline" size={20} color="#fff" />
              <Text style={styles.swipeDeleteText}>Excluir</Text>
            </Pressable>
            <Pressable style={styles.swipePay} onPress={onPay}>
              <MaterialIcons name="check" size={20} color="#000" />
              <Text style={styles.swipePayText}>Pagar</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.swipeDelete} onPress={onDelete}>
            <MaterialIcons name="delete-outline" size={20} color="#fff" />
            <Text style={styles.swipeDeleteText}>Excluir</Text>
          </Pressable>
        )
      }
      overshootRight={false}
      onSwipeableOpen={() => haptic.light()}
    >
      {children}
    </Swipeable>
  );
}

function CreditPurchaseGroupedRow({ item }: { item: CreditTransaction }) {
  const parcelLabel =
    item.totalInstallments > 1
      ? `${item.installmentNumber}/${item.totalInstallments}`
      : 'à vista';

  const metaParts = [parcelLabel, `Fatura ${item.competence}`, formatDate(item.purchaseDate)];
  if (item.categoryName) metaParts.unshift(item.categoryName);

  return (
    <GroupedListRow
      showLeadingIcon={false}
      interactive
      title={item.description}
      meta={metaParts.join(' · ')}
      subtitle={
        !item.categoryName ? 'Sem categoria · toque para definir' : undefined
      }
      subtitleStyle={!item.categoryName ? styles.uncategorizedSubtitle : undefined}
      amount={formatCurrency(item.amount)}
      amountColor={colors.expense}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 100 },
  hero: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.xs,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  heroAccent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  heroLimit: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  heroSub: { color: colors.textMuted, fontSize: font.sm },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  actionBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: `${colors.primary}66`,
    backgroundColor: colors.surface,
  },
  actionBtnText: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  invoiceListCard: { marginTop: spacing.sm + 2 },
  emptyHint: { color: colors.textSubtle, fontSize: font.sm, marginBottom: spacing.md },
  periodRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  periodChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  periodChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  periodChipLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  periodChipLabelActive: { color: colors.primary, fontWeight: '600' },
  purchaseGroupGap: { gap: spacing.xs, marginBottom: spacing.sm },
  swipeActionsRow: {
    flexDirection: 'row',
    height: '100%',
  },
  swipeDelete: {
    width: 84,
    backgroundColor: colors.expense,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipeDeleteText: { color: '#fff', fontSize: font.sm, fontWeight: '600' },
  swipePay: {
    width: 84,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipePayText: { color: '#000', fontSize: font.sm, fontWeight: '700' },
  uncategorizedSubtitle: { color: colors.primary, opacity: 0.85 },
});
