import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { CategoryPicker } from '@/components/CategoryPicker';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getCreditCard } from '@/services/creditCards';
import {
  getInvoicesByCard,
  getInvoiceStatusLabel,
  syncClosedInvoices,
} from '@/services/invoices';
import { payPayableItem } from '@/services/payables';
import {
  createCreditPurchase,
  createExistingInstallmentPlan,
  getCreditTransactionsByCard,
} from '@/services/creditTransactions';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';
import { CreditCard, CreditTransaction, Invoice, InvoiceStatus } from '@/types';
import { formatCompetenceLabel } from '@/utils/billing';
import { creditTransactionToCategorizeTarget } from '@/utils/categorization';
import { formatCurrency, formatDate, formatFullDate } from '@/utils/format';
import { parseAmount } from '@/utils/parse';

type PurchaseMode = 'new' | 'existing';

export default function CardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const cardId = Number(id);

  const [card, setCard] = useState<CreditCard | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchases, setPurchases] = useState<CreditTransaction[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [purchaseMode, setPurchaseMode] = useState<PurchaseMode>('new');
  const [loading, setLoading] = useState(false);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [installments, setInstallments] = useState('1');
  const [totalInstallments, setTotalInstallments] = useState('12');
  const [remainingInstallments, setRemainingInstallments] = useState('8');
  const [notes, setNotes] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback(() => {
    if (!cardId || isNaN(cardId)) return;
    syncClosedInvoices(cardId);
    setCard(getCreditCard(cardId));
    setInvoices(getInvoicesByCard(cardId));
    setPurchases(getCreditTransactionsByCard(cardId));
  }, [cardId]);

  useFocusEffect(load);

  const { promptDeleteCredit } = useTransactionDelete(load);

  function resetPurchaseForm() {
    setDescription('');
    setAmount('');
    setPurchaseDate(todayISO());
    setInstallments('1');
    setTotalInstallments('12');
    setRemainingInstallments('8');
    setNotes('');
    setCategoryId(null);
    setPurchaseMode('new');
  }

  function openPurchaseSheet() {
    resetPurchaseForm();
    setSheetVisible(true);
  }

  function handleClose() {
    Keyboard.dismiss();
    setSheetVisible(false);
  }

  function handleCreatePurchase() {
    const parsedAmount = parseAmount(amount);
    if (!description.trim() || parsedAmount === null) return;

    setLoading(true);
    try {
      if (purchaseMode === 'new') {
        const count = Math.max(1, parseInt(installments, 10) || 1);
        createCreditPurchase({
          creditCardId: cardId,
          description: description.trim(),
          totalAmount: parsedAmount,
          purchaseDate: new Date(purchaseDate).toISOString(),
          installments: count,
          notes: notes.trim() || null,
          categoryId,
        });
      } else {
        const total = parseInt(totalInstallments, 10);
        const remaining = parseInt(remainingInstallments, 10);
        if (!total || !remaining || remaining > total) {
          Alert.alert('Erro', 'Informe parcelas totais e restantes válidas.');
          setLoading(false);
          return;
        }
        createExistingInstallmentPlan({
          creditCardId: cardId,
          description: description.trim(),
          totalAmount: parsedAmount,
          totalInstallments: total,
          remainingInstallments: remaining,
          approximatePurchaseDate: new Date(purchaseDate).toISOString(),
          notes: notes.trim() || null,
          categoryId,
        });
      }
      Keyboard.dismiss();
      setSheetVisible(false);
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  function handlePayInvoice(invoice: Invoice) {
    const status = invoice.displayStatus ?? invoice.status;
    if (status === 'paid') return;

    Alert.alert(
      'Pagar fatura',
      `Confirmar pagamento de ${formatCurrency(invoice.totalAmount ?? 0)}?\nSerá debitado da conta vinculada.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Pagar',
          onPress: () => {
            try {
              payPayableItem('credit_card_invoice', invoice.id);
              load();
            } catch (e) {
              Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível pagar.');
            }
          },
        },
      ]
    );
  }

  if (!card) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <MaterialIcons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
        </View>
        <EmptyState icon="credit-card" message="Cartão não encontrado" />
      </SafeAreaView>
    );
  }

  const accent = card.color ?? colors.primary;
  const used = card.usedLimit ?? 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{card.name}</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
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
            </View>

            <Text style={styles.sectionTitle}>Faturas</Text>
          </>
        }
        renderItem={({ item }) => (
          <InvoiceRow invoice={item} onPay={() => handlePayInvoice(item)} />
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

      <FAB onPress={openPurchaseSheet} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Nova compra</Text>

          <View style={styles.modeToggle}>
            <Pressable
              onPress={() => setPurchaseMode('new')}
              style={[styles.modeBtn, purchaseMode === 'new' && styles.modeBtnActive]}
            >
              <Text
                style={[
                  styles.modeBtnLabel,
                  purchaseMode === 'new' && styles.modeBtnLabelActive,
                ]}
              >
                Compra nova
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPurchaseMode('existing')}
              style={[styles.modeBtn, purchaseMode === 'existing' && styles.modeBtnActive]}
            >
              <Text
                style={[
                  styles.modeBtnLabel,
                  purchaseMode === 'existing' && styles.modeBtnLabelActive,
                ]}
              >
                Parcelas anteriores
              </Text>
            </Pressable>
          </View>

          <Field label="Descrição">
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Ex: Notebook, Viagem..."
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          <Field label={purchaseMode === 'new' ? 'Valor total (R$)' : 'Valor total da compra (R$)'}>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0,00"
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          <Field
            label={
              purchaseMode === 'new'
                ? 'Data da compra (AAAA-MM-DD)'
                : 'Data aproximada da compra (AAAA-MM-DD)'
            }
          >
            <TextInput
              style={styles.input}
              value={purchaseDate}
              onChangeText={setPurchaseDate}
              placeholder="2026-01-15"
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          {purchaseMode === 'new' ? (
            <Field label="Parcelas">
              <TextInput
                style={styles.input}
                value={installments}
                onChangeText={setInstallments}
                keyboardType="number-pad"
                placeholder="1"
                placeholderTextColor={colors.textSubtle}
              />
            </Field>
          ) : (
            <View style={styles.row}>
              <Field label="Total parcelas" style={styles.flex1}>
                <TextInput
                  style={styles.input}
                  value={totalInstallments}
                  onChangeText={setTotalInstallments}
                  keyboardType="number-pad"
                  placeholderTextColor={colors.textSubtle}
                />
              </Field>
              <Field label="Restantes" style={styles.flex1}>
                <TextInput
                  style={styles.input}
                  value={remainingInstallments}
                  onChangeText={setRemainingInstallments}
                  keyboardType="number-pad"
                  placeholderTextColor={colors.textSubtle}
                />
              </Field>
            </View>
          )}

          {purchaseMode === 'existing' && (
            <Text style={styles.hint}>
              Serão geradas apenas as parcelas futuras. Parcelas já pagas são ignoradas.
            </Text>
          )}

          <CategoryPicker value={categoryId} onChange={setCategoryId} />

          <Field label="Observações (opcional)">
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          <View style={styles.actions}>
            <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
            <Button
              label="Salvar"
              onPress={handleCreatePurchase}
              loading={loading}
              disabled={!description.trim() || parseAmount(amount) === null}
              style={styles.flex1}
            />
          </View>
        </View>
      </AppBottomSheet>

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={load}
      />
    </SafeAreaView>
  );
}

function Field({
  label,
  children,
  style,
}: {
  label: string;
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={[fieldStyles.group, style]}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  group: { gap: spacing.xs },
  label: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
});

function InvoiceRow({
  invoice,
  onPay,
}: {
  invoice: Invoice;
  onPay: () => void;
}) {
  const status = (invoice.displayStatus ?? invoice.status) as InvoiceStatus;
  const statusColor =
    status === 'paid'
      ? colors.income
      : status === 'closed'
        ? colors.expense
        : colors.primary;

  return (
    <Card style={styles.invoiceRow}>
      <View style={styles.invoiceInfo}>
        <Text style={styles.invoiceTitle}>{formatCompetenceLabel(invoice.competence)}</Text>
        <Text style={styles.invoiceMeta}>
          Vence {formatFullDate(invoice.dueDate)} · {getInvoiceStatusLabel(status)}
        </Text>
      </View>
      <View style={styles.invoiceRight}>
        <Text style={styles.invoiceAmount}>{formatCurrency(invoice.totalAmount ?? 0)}</Text>
        {status !== 'paid' && (invoice.totalAmount ?? 0) > 0 && (
          <Pressable onPress={onPay} style={[styles.payBtn, { borderColor: statusColor }]}>
            <Text style={[styles.payBtnLabel, { color: statusColor }]}>Pagar</Text>
          </Pressable>
        )}
        {status === 'paid' && (
          <MaterialIcons name="check-circle" size={22} color={colors.income} />
        )}
      </View>
    </Card>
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
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityHint="Mantenha pressionado para excluir"
    >
      <Card style={styles.purchaseRow}>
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
      </Card>
    </Pressable>
  );
}

function todayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  headerTitle: {
    flex: 1,
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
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
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  modeBtnActive: { backgroundColor: colors.primaryMuted },
  modeBtnLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  modeBtnLabelActive: { color: colors.primary },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: font.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputMultiline: { minHeight: 72, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  hint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
});
