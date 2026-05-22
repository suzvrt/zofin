import React, { useCallback, useState } from 'react';
import {
  FlatList,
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

import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { PressableCard } from '@/components/PressableCard';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { FAB } from '@/components/FAB';
import { NewTransactionSheet } from '@/components/NewTransactionSheet';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getCreditCard } from '@/services/creditCards';
import {
  getInvoicesByCard,
  getInvoiceStatusLabel,
  syncClosedInvoices,
} from '@/services/invoices';
import { payPayableItem } from '@/services/payables';
import { getCreditTransactionsByCard } from '@/services/creditTransactions';
import { useDeleteStatement } from '@/hooks/useDeleteStatement';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { getStatementDeletePreview } from '@/services/statements';
import { CreditCard, CreditTransaction, Invoice, InvoiceStatus } from '@/types';
import { formatCompetenceLabel } from '@/utils/billing';
import { creditTransactionToCategorizeTarget } from '@/utils/categorization';
import { formatCurrency, formatDate, formatFullDate } from '@/utils/format';

export default function CardDetailScreen() {
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const cardId = Number(id);

  const [card, setCard] = useState<CreditCard | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchases, setPurchases] = useState<CreditTransaction[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback(() => {
    if (!cardId || isNaN(cardId)) return;
    syncClosedInvoices(cardId);
    setCard(getCreditCard(cardId));
    setInvoices(getInvoicesByCard(cardId));
    setPurchases(getCreditTransactionsByCard(cardId));
  }, [cardId]);

  useFocusEffect(load);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: card?.name ?? 'Cartão',
    });
  }, [navigation, card?.name]);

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
          data={invoices}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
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
              <Pressable
                style={styles.importBtn}
                onPress={() =>
                  router.push({
                    pathname: '/card/import-csv',
                    params: { cardId: String(cardId), bank: 'xp' },
                  })
                }
              >
                <MaterialIcons name="upload-file" size={18} color={colors.primary} />
                <Text style={styles.importBtnLabel}>Importar fatura CSV</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>Faturas</Text>
          </>
        }
        renderItem={({ item }) => (
          <InvoiceRow
            invoice={item}
            cardId={cardId}
            onPay={() => handlePayInvoice(item)}
            onDelete={() => promptDeleteStatement(item.id)}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <Text style={styles.emptyHint}>Nenhuma fatura ainda. Registre uma compra.</Text>
        }
        ListFooterComponent={
          <>
            <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
              Compras e parcelas
            </Text>
            {purchases.length === 0 ? (
              <Text style={styles.emptyHint}>Nenhuma compra registrada.</Text>
            ) : (
              purchases.map((p) => (
                <PurchaseRow
                  key={p.id}
                  item={p}
                  onPress={() =>
                    setCategorizeTarget(creditTransactionToCategorizeTarget(p))
                  }
                  onLongPress={() => promptDeleteCredit(p)}
                />
              ))
            )}
          </>
        }
      />

      <FAB onPress={() => setSheetVisible(true)} />

      <NewTransactionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onCreated={load}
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

function InvoiceRow({
  invoice,
  cardId,
  onPay,
  onDelete,
}: {
  invoice: Invoice;
  cardId: number;
  onPay: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const status = (invoice.displayStatus ?? invoice.status) as InvoiceStatus;
  const deletePreview = getStatementDeletePreview(invoice.id);
  const statusColor =
    status === 'paid'
      ? colors.income
      : status === 'closed'
        ? colors.expense
        : colors.primary;

  return (
    <PressableCard
      onPress={() =>
        router.push({
          pathname: '/card/invoice/[id]',
          params: { id: String(invoice.id), cardId: String(cardId) },
        })
      }
      onLongPress={onDelete}
      accessibilityHint="Mantenha pressionado para excluir a fatura"
    >
      <SurfaceCard style={styles.invoiceRow}>
        <View style={styles.invoiceInfo}>
          <Text style={styles.invoiceTitle}>
            {formatCompetenceLabel(invoice.competence)}
          </Text>
          <Text style={styles.invoiceMeta}>
            Competência {invoice.competence} · Vence {formatFullDate(invoice.dueDate)}
          </Text>
          <Text style={styles.invoiceMeta}>{getInvoiceStatusLabel(status)}</Text>
        </View>
        <View style={styles.invoiceRight}>
          <Text style={styles.invoiceAmount}>
            {formatCurrency(invoice.totalAmount ?? 0)}
          </Text>
          <View style={styles.invoiceActions}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onDelete();
              }}
              hitSlop={8}
              accessibilityLabel="Excluir fatura"
            >
              <MaterialIcons name="delete-outline" size={20} color={colors.expense} />
            </Pressable>
            {status !== 'paid' && (invoice.totalAmount ?? 0) > 0 && (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation?.();
                  onPay();
                }}
                style={[styles.payBtn, { borderColor: statusColor }]}
              >
                <Text style={[styles.payBtnLabel, { color: statusColor }]}>Pagar</Text>
              </Pressable>
            )}
            {status === 'paid' && (
              <MaterialIcons name="check-circle" size={22} color={colors.income} />
            )}
          </View>
        </View>
      </SurfaceCard>
    </PressableCard>
  );
}

function PurchaseRow({
  item,
  onPress,
  onLongPress,
}: {
  item: CreditTransaction;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const parcelLabel =
    item.totalInstallments > 1
      ? `${item.installmentNumber}/${item.totalInstallments}`
      : 'à vista';

  const metaParts = [parcelLabel, `Fatura ${item.competence}`, formatDate(item.purchaseDate)];
  if (item.categoryName) metaParts.unshift(item.categoryName);

  return (
    <PressableCard
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityHint="Mantenha pressionado para excluir"
    >
      <SurfaceCard style={styles.purchaseRow}>
        <View style={styles.purchaseInfo}>
          <Text style={styles.purchaseDesc} numberOfLines={1}>
            {item.description}
          </Text>
          <Text style={styles.purchaseMeta}>{metaParts.join(' · ')}</Text>
          {!item.categoryName && (
            <Text style={styles.purchaseUncategorized}>
              Sem categoria · toque para definir
            </Text>
          )}
        </View>
        <Text style={styles.purchaseAmount}>{formatCurrency(item.amount)}</Text>
      </SurfaceCard>
    </PressableCard>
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
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: `${colors.primary}66`,
    alignSelf: 'flex-start',
  },
  importBtnLabel: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  emptyHint: { color: colors.textSubtle, fontSize: font.sm, marginBottom: spacing.md },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  invoiceInfo: { flex: 1, gap: 2 },
  invoiceTitle: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  invoiceMeta: { color: colors.textMuted, fontSize: font.sm },
  invoiceRight: { alignItems: 'flex-end', gap: spacing.xs },
  invoiceActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  invoiceAmount: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  payBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  payBtnLabel: { fontSize: font.sm, fontWeight: '600' },
  purchaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  purchaseInfo: { flex: 1, gap: 2 },
  purchaseDesc: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  purchaseMeta: { color: colors.textMuted, fontSize: font.sm },
  purchaseUncategorized: { color: colors.primary, fontSize: font.sm, opacity: 0.85 },
  purchaseAmount: { color: colors.expense, fontSize: font.md, fontWeight: '600' },
});
