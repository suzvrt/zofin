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

import { CreditCardFormSheet } from '@/components/cards/CreditCardFormSheet';
import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { FAB } from '@/components/FAB';
import { LoadMoreRow } from '@/components/list/LoadMoreRow';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListRow } from '@/components/list/GroupedListRow';
import { GroupedListSwipeRow } from '@/components/list/GroupedListSwipeRow';
import {
  ListSwipeActionsRow,
  ListSwipeDeleteAction,
  ListSwipePayAction,
  ListSwipePrimaryAction,
} from '@/components/list/list-swipe-actions';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { TransactionDateSeparator } from '@/components/TransactionDateSeparator';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { LIST_PAGE_INITIAL, LIST_PAGE_MORE } from '@/constants/list-pagination';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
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
import type { AnalyticsPeriod } from '@/services/financial/analytics';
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

function cardPurchasePeriod(
  preset: PurchasePeriodPreset,
  reference = new Date()
): AnalyticsPeriod | undefined {
  if (preset === 'all') return undefined;

  const end = new Date(reference);
  end.setHours(12, 0, 0, 0);
  const start = new Date(end);
  const days =
    preset === 'last_7_days' ? 7 : preset === 'last_30_days' ? 30 : 90;
  start.setDate(start.getDate() - (days - 1));

  const toIso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return { start: toIso(start), end: toIso(end) };
}

export default function CardDetailScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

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
  const [editSheetVisible, setEditSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const loadPurchases = useCallback(
    (limit: number, preset: PurchasePeriodPreset) => {
      if (!cardId || isNaN(cardId)) return;
      const period = cardPurchasePeriod(preset);
      const query = { limit, period };
      setPurchases(getCreditTransactionsByCard(cardId, query));
      setPurchasesTotal(getCreditTransactionCountByCard(cardId, { period }));
    },
    [cardId]
  );

  const load = useCallback(() => {
    if (!cardId || isNaN(cardId)) return;
    syncClosedInvoices(cardId);
    setCard(getCreditCard(cardId));
    setInvoices(getInvoicesByCard(cardId));
    loadPurchases(purchaseLimit, periodPreset);
  }, [cardId, purchaseLimit, periodPreset, loadPurchases]);

  useFocusEffect(
    useCallback(() => {
      setPurchaseLimit(LIST_PAGE_INITIAL);
      if (!cardId || isNaN(cardId)) return;
      syncClosedInvoices(cardId);
      setCard(getCreditCard(cardId));
      setInvoices(getInvoicesByCard(cardId));
      loadPurchases(LIST_PAGE_INITIAL, periodPreset);
    }, [cardId, loadPurchases, periodPreset])
  );

  const handlePeriodChange = useCallback(
    (preset: PurchasePeriodPreset) => {
      haptic.select();
      setPeriodPreset(preset);
      setPurchaseLimit(LIST_PAGE_INITIAL);
      loadPurchases(LIST_PAGE_INITIAL, preset);
    },
    [loadPurchases]
  );

  const canLoadMorePurchases = purchases.length < purchasesTotal;

  const groupedPurchases = useMemo(() => {
    const byDate = new Map<string, CreditTransaction[]>();
    for (const purchase of purchases) {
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
  }, [purchases]);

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
    loadPurchases(nextLimit, periodPreset);
  }, [purchaseLimit, purchases.length, purchasesTotal, loadPurchases, periodPreset]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: card?.name ?? 'Cartão',
      headerRight: () =>
        card ? (
          <StackHeaderButton
            edge="trailing"
            icon="edit"
            iconSize={20}
            onPress={() => setEditSheetVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Editar cartão"
          />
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
                    pathname: '/card/import-statement',
                    params: { cardId: String(cardId), bank: 'xp', format: 'csv' },
                  })
                }
              >
                <MaterialIcons name="upload-file" size={18} color={colors.primary} />
                <Text style={styles.actionBtnText}>Importar CSV (XP)</Text>
              </Pressable>
              <Pressable
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/card/import-statement',
                    params: { cardId: String(cardId), bank: 'itau', format: 'pdf' },
                  })
                }
              >
                <MaterialIcons
                  name="picture-as-pdf"
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.actionBtnText}>Importar PDF (Itaú)</Text>
              </Pressable>
            </View>

            <ListSectionHeader title="Faturas" />
            {invoices.length === 0 ? (
              <Text style={styles.emptyHint}>Nenhuma fatura ainda. Registre uma compra.</Text>
            ) : (
              <GroupedListCard style={styles.invoiceListCard}>
                {invoices.map((invoice, index) => {
                  const status = (invoice.displayStatus ?? invoice.status) as InvoiceStatus;
                  const canPay = status !== 'paid' && (invoice.totalAmount ?? 0) > 0;

                  return (
                    <GroupedListSwipeRow
                      key={invoice.id}
                      isFirst={index === 0}
                      onPress={() =>
                        router.push({
                          pathname: '/card/invoice/[id]',
                          params: { id: String(invoice.id), cardId: String(cardId) },
                        })
                      }
                      accessibilityHint="Arraste para pagar ou excluir"
                      renderRightActions={() =>
                        canPay ? (
                          <ListSwipeActionsRow>
                            <ListSwipeDeleteAction
                              onPress={() => promptDeleteStatement(invoice.id)}
                            />
                            <ListSwipePayAction
                              onPress={() => handlePayInvoice(invoice)}
                            />
                          </ListSwipeActionsRow>
                        ) : (
                          <ListSwipeDeleteAction
                            onPress={() => promptDeleteStatement(invoice.id)}
                          />
                        )
                      }
                    >
                      <InvoiceGroupedRow invoice={invoice} />
                    </GroupedListSwipeRow>
                  );
                })}
              </GroupedListCard>
            )}
            {purchases.length === 0 ? (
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
                    onPress={() => handlePeriodChange(filter.id)}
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
                      <GroupedListSwipeRow
                        key={purchase.id}
                        isFirst={index === 0}
                        onPress={() =>
                          setCategorizeTarget(
                            creditTransactionToCategorizeTarget(purchase)
                          )
                        }
                        accessibilityHint="Arraste para excluir ou categorizar"
                        renderRightActions={() => (
                          <ListSwipeActionsRow>
                            <ListSwipeDeleteAction
                              onPress={() => promptDeleteCredit(purchase)}
                            />
                            <ListSwipePrimaryAction
                              icon="label-outline"
                              label="Categoria"
                              onPress={() =>
                                setCategorizeTarget(
                                  creditTransactionToCategorizeTarget(purchase)
                                )
                              }
                            />
                          </ListSwipeActionsRow>
                        )}
                      >
                        <CreditPurchaseGroupedRow item={purchase} />
                      </GroupedListSwipeRow>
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
          setPurchaseLimit(LIST_PAGE_INITIAL);
          if (!cardId || isNaN(cardId)) return;
          syncClosedInvoices(cardId);
          setCard(getCreditCard(cardId));
          setInvoices(getInvoicesByCard(cardId));
          loadPurchases(LIST_PAGE_INITIAL, periodPreset);
        }}
        preset={{ creditCardId: cardId, lockCredit: true }}
      />

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={load}
      />

      <CreditCardFormSheet
        visible={editSheetVisible}
        onClose={() => setEditSheetVisible(false)}
        card={card}
        onSaved={load}
        onDeleted={() => router.back()}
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
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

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

function CreditPurchaseGroupedRow({ item }: { item: CreditTransaction }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const parcelLabel =
    item.totalInstallments > 1
      ? `${item.installmentNumber}/${item.totalInstallments}`
      : 'à vista';

  const metaParts = [parcelLabel, `Fatura ${item.competence}`];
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

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 100 },
  hero: {
    borderRadius: radius.lg,
    backgroundColor: c.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.xs,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  heroAccent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  heroLimit: {
    color: c.text,
    fontSize: font.xxl,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  heroSub: { color: c.textMuted, fontSize: font.sm },
  actionsRow: { marginBottom: spacing.md, gap: spacing.sm },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: `${c.primary}66`,
    backgroundColor: c.surface,
    alignSelf: 'stretch',
  },
  actionBtnText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
    flexShrink: 1,
  },
  invoiceListCard: { marginTop: spacing.sm + 2 },
  emptyHint: { color: c.textSubtle, fontSize: font.sm, marginBottom: spacing.md },
  periodRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  periodChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  periodChipActive: {
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  periodChipLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '500' },
  periodChipLabelActive: { color: c.primary, fontWeight: '600' },
  purchaseGroupGap: { gap: spacing.xs, marginBottom: spacing.sm },
  uncategorizedSubtitle: { color: c.primary, opacity: 0.85 },
});
}

