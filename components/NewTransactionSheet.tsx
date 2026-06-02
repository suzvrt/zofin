import React, { useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
import { IncomeTypePicker } from '@/components/IncomeTypePicker';
import { DateField } from '@/components/form/DateField';
import { CurrencyInput } from '@/components/CurrencyInput';
import { AnimatedFormModeSlot } from '@/components/form/AnimatedFormModeSlot';
import { AnimatedFormSection, FormAnimatedLayout } from '@/components/form/AnimatedFormSection';
import { getTransactionFormSlotKey } from '@/components/form/transaction-form-slot';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import {
  PAYMENT_METHOD_ICONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
  requiresAccount,
  requiresCreditCard,
} from '@/constants/payment-method';
import {
  INCOME_TYPE_PLACEHOLDERS,
  incomeTypeSupportsInvestmentLink,
  type IncomeType,
} from '@/constants/income-type';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { getAccounts } from '@/services/accounts';
import { getCreditCards } from '@/services/creditCards';
import { getInvestments } from '@/services/investments';
import {
  createFinancialEntry,
  type FinancialEntryMode,
} from '@/services/financial/create-entry';
import { getInstallmentPreview } from '@/services/financial/installment-preview';
import { invalidateAfterTransactionWrite } from '@/services/transaction-cache-invalidation';
import type { Account, CreditCard, Investment, TransactionType } from '@/types';
import { todayIso } from '@/utils/date-input';
import { centsToReaisOrNull } from '@/utils/currency';
import { QrScanEntryLink } from '@/components/qr-scanner/QrScanEntryLink';

export type NewTransactionPreset = {
  /** Atalho: pré-seleciona cartão e restringe ao fluxo de crédito. */
  creditCardId?: number;
  lockCredit?: boolean;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
  preset?: NewTransactionPreset;
};

type SheetMode = TransactionType | 'transfer';
type CreditPurchaseMode = 'new' | 'existing';

function ChipSelector<T extends { id: number }>({
  label,
  items,
  selectedId,
  onSelect,
  renderLabel,
  emptyMessage,
}: {
  label: string;
  items: T[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  renderLabel: (item: T) => string;
  emptyMessage: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      {items.length === 0 ? (
        <Text style={styles.emptyHint}>{emptyMessage}</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onSelect(item.id)}
              style={[styles.chip, selectedId === item.id && styles.chipActive]}
            >
              <Text
                style={[styles.chipLabel, selectedId === item.id && styles.chipLabelActive]}
              >
                {renderLabel(item)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export function NewTransactionSheet({visible, onClose, onCreated, preset }: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const { alert } = useConfirmDialog();
  const lockCredit = Boolean(preset?.lockCredit && preset.creditCardId);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(false);

  const [sheetMode, setSheetMode] = useState<SheetMode>('expense');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('debit_account');
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [amountCents, setAmountCents] = useState(0);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [incomeType, setIncomeType] = useState<IncomeType>('salary');
  const [selectedInvestmentId, setSelectedInvestmentId] = useState<number | null>(null);
  const [creditPurchaseMode, setCreditPurchaseMode] = useState<CreditPurchaseMode>('new');
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState('2');
  const [totalInstallments, setTotalInstallments] = useState('12');
  const [remainingInstallments, setRemainingInstallments] = useState('8');
  const [purchaseDate, setPurchaseDate] = useState(todayIso());
  const { attempted, markAttempted, resetAttempted, fieldError } = useFormValidation();

  useEffect(() => {
    if (!visible) return;
    const accs = getAccounts();
    const activeCards = getCreditCards(true);
    const activeInvestments = getInvestments(false);
    setAccounts(accs);
    setCards(activeCards);
    setInvestments(activeInvestments);

    if (accs.length > 0) {
      setSelectedAccountId((prev) => prev ?? accs[0].id);
      if (accs.length > 1) {
        setToAccountId((prev) => prev ?? accs[1].id);
      } else {
        setToAccountId((prev) => prev ?? accs[0].id);
      }
    }

    if (preset?.creditCardId) {
      setSelectedCardId(preset.creditCardId);
      setPaymentMethod('credit');
      setSheetMode('expense');
    } else if (activeCards.length > 0) {
      setSelectedCardId((prev) => prev ?? activeCards[0].id);
    }
  }, [visible, preset?.creditCardId]);

  function resetForm() {
    setAmountCents(0);
    setDescription('');
    setCategoryId(null);
    setIncomeType('salary');
    setSelectedInvestmentId(null);
    setCreditPurchaseMode('new');
    setIsInstallment(false);
    setInstallments('2');
    setTotalInstallments('12');
    setRemainingInstallments('8');
    setPurchaseDate(todayIso());
    resetAttempted();
    if (lockCredit) {
      setSheetMode('expense');
      setPaymentMethod('credit');
      setSelectedCardId(preset?.creditCardId ?? null);
    } else {
      setSheetMode('income');
      setPaymentMethod('debit_account');
    }
  }

  function handleClose() {
    Keyboard.dismiss();
    onClose();
  }

  function handleOpen() {
    resetForm();
  }

  useEffect(() => {
    if (visible) handleOpen();
  }, [visible]);

  function changeMode(mode: SheetMode) {
    setSheetMode(mode);
    if (mode === 'expense' && !lockCredit) {
      setPaymentMethod('debit_account');
    }
  }

  function changePaymentMethod(method: PaymentMethod) {
    setPaymentMethod(method);
  }

  const parsedAmount = centsToReaisOrNull(amountCents);
  const installmentCount =
    creditPurchaseMode === 'existing'
      ? Math.max(1, parseInt(remainingInstallments, 10) || 1)
      : isInstallment
        ? Math.max(2, parseInt(installments, 10) || 2)
        : 1;

  const installmentPreview = useMemo(() => {
    if (
      sheetMode !== 'expense' ||
      !requiresCreditCard(paymentMethod) ||
      parsedAmount === null
    ) {
      return null;
    }
    return getInstallmentPreview(
      parsedAmount,
      installmentCount,
      new Date(purchaseDate).toISOString()
    );
  }, [sheetMode, paymentMethod, parsedAmount, installmentCount, purchaseDate]);

  const showPaymentMethod = sheetMode === 'expense' && !lockCredit;
  const showCredit =
    sheetMode === 'expense' && requiresCreditCard(paymentMethod);
  const showCategory = sheetMode === 'expense';
  const showTransfer = sheetMode === 'transfer';
  const showInvestmentLink =
    sheetMode === 'income' && incomeTypeSupportsInvestmentLink(incomeType);

  const formErrors = useMemo(() => {
    const errors: {
      amount?: string;
      description?: string;
      account?: string;
      transfer?: string;
      card?: string;
      installments?: string;
    } = {};

    if (parsedAmount === null) {
      errors.amount = 'Campo obrigatório';
    }

    if (sheetMode !== 'transfer' && !description.trim()) {
      errors.description = 'Campo obrigatório';
    }

    if (sheetMode === 'transfer') {
      if (!selectedAccountId || !toAccountId) {
        errors.transfer = 'Selecione as contas';
      } else if (selectedAccountId === toAccountId) {
        errors.transfer = 'Escolha contas diferentes';
      }
    }

    if (sheetMode === 'income' && !selectedAccountId) {
      errors.account = 'Selecione uma conta';
    }

    if (
      sheetMode === 'expense' &&
      requiresAccount(paymentMethod) &&
      !selectedAccountId
    ) {
      errors.account = 'Selecione uma conta';
    }

    if (showCredit && !selectedCardId) {
      errors.card = 'Selecione um cartão';
    }

    if (showCredit && creditPurchaseMode === 'existing') {
      const total = parseInt(totalInstallments, 10);
      const remaining = parseInt(remainingInstallments, 10);
      if (!total || !remaining) {
        errors.installments = 'Campo obrigatório';
      } else if (remaining > total) {
        errors.installments = 'Restantes não pode ser maior que o total';
      }
    }

    if (showCredit && creditPurchaseMode === 'new' && isInstallment) {
      const n = parseInt(installments, 10);
      if (!n || n < 2) {
        errors.installments = 'Informe pelo menos 2 parcelas';
      }
    }

    return errors;
  }, [
    parsedAmount,
    amountCents,
    sheetMode,
    description,
    paymentMethod,
    selectedAccountId,
    toAccountId,
    selectedCardId,
    showCredit,
    creditPurchaseMode,
    totalInstallments,
    remainingInstallments,
    isInstallment,
    installments,
  ]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleCreate() {
    markAttempted();
    if (hasFormErrors || parsedAmount === null) return;

    setLoading(true);
    try {
      const mode = sheetMode as FinancialEntryMode;
      createFinancialEntry({
        mode,
        amount: parsedAmount,
        description: description.trim(),
        categoryId: sheetMode === 'expense' ? categoryId : undefined,
        paymentMethod: sheetMode === 'expense' ? paymentMethod : undefined,
        accountId: selectedAccountId ?? undefined,
        fromAccountId: selectedAccountId ?? undefined,
        toAccountId: toAccountId ?? undefined,
        creditCardId: selectedCardId ?? undefined,
        installments:
          requiresCreditCard(paymentMethod) && creditPurchaseMode === 'new'
            ? installmentCount
            : undefined,
        purchaseDate: requiresCreditCard(paymentMethod) ? purchaseDate : undefined,
        existingInstallmentPlan:
          requiresCreditCard(paymentMethod) && creditPurchaseMode === 'existing'
            ? {
                totalInstallments: parseInt(totalInstallments, 10),
                remainingInstallments: parseInt(remainingInstallments, 10),
              }
            : undefined,
        incomeType: sheetMode === 'income' ? incomeType : undefined,
        investmentId:
          sheetMode === 'income' && showInvestmentLink
            ? selectedInvestmentId
            : undefined,
      });
      Keyboard.dismiss();
      onClose();
      invalidateAfterTransactionWrite();
      onCreated();
    } catch (e) {
      alert({
        title: 'Erro',
        message:
          e instanceof Error ? e.message : 'Não foi possível salvar a transação.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  const selectedCard = cards.find((c) => c.id === selectedCardId);

  return (
    <AppBottomSheet visible={visible} onClose={handleClose}>
      <FormAnimatedLayout style={styles.sheetContent}>
        <Text style={styles.sheetTitle}>Nova transação</Text>

        {sheetMode === 'expense' && !lockCredit && (
          <QrScanEntryLink onBeforeNavigate={handleClose} />
        )}

        {!lockCredit && (
          <View style={styles.typeToggle}>
            <Pressable
              onPress={() => changeMode('income')}
              style={[styles.typeBtn, sheetMode === 'income' && styles.typeBtnIncome]}
            >
              <MaterialIcons
                name="arrow-downward"
                size={16}
                color={sheetMode === 'income' ? colors.inkOnPrimary : colors.textMuted}
              />
              <Text
                style={[styles.typeBtnLabel, sheetMode === 'income' && styles.typeBtnLabelDark]}
              >
                Entrada
              </Text>
            </Pressable>
            <Pressable
              onPress={() => changeMode('expense')}
              style={[styles.typeBtn, sheetMode === 'expense' && styles.typeBtnExpense]}
            >
              <MaterialIcons
                name="arrow-upward"
                size={16}
                color={sheetMode === 'expense' ? colors.inkOnDanger : colors.textMuted}
              />
              <Text
                style={[styles.typeBtnLabel, sheetMode === 'expense' && styles.typeBtnLabelLight]}
              >
                Saída
              </Text>
            </Pressable>
            <Pressable
              onPress={() => changeMode('transfer')}
              style={[styles.typeBtn, sheetMode === 'transfer' && styles.typeBtnTransfer]}
            >
              <MaterialIcons
                name="swap-horiz"
                size={16}
                color={sheetMode === 'transfer' ? colors.primary : colors.textMuted}
              />
              <Text
                style={[
                  styles.typeBtnLabel,
                  sheetMode === 'transfer' && styles.typeBtnLabelTransfer,
                ]}
              >
                Transferir
              </Text>
            </Pressable>
          </View>
        )}

        {lockCredit && selectedCard && (
          <View style={styles.creditContext}>
            <MaterialIcons name="credit-card" size={18} color={colors.primary} />
            <Text style={styles.creditContextText}>{selectedCard.name}</Text>
          </View>
        )}

        <AnimatedFormSection visible={showPaymentMethod}>
          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Método de pagamento</Text>
            <View style={styles.paymentGrid}>
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <Pressable
                    key={method}
                    onPress={() => changePaymentMethod(method)}
                    style={[styles.paymentChip, active && styles.paymentChipActive]}
                  >
                    <MaterialIcons
                      name={PAYMENT_METHOD_ICONS[method]}
                      size={16}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={[styles.paymentChipLabel, active && styles.paymentChipLabelActive]}
                      numberOfLines={2}
                    >
                      {PAYMENT_METHOD_LABELS[method]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </AnimatedFormSection>

        <AnimatedFormModeSlot
          slotKey={getTransactionFormSlotKey(sheetMode, paymentMethod)}
          render={(key) => {
            if (key === 'transfer') {
              return (
                <>
                  <ChipSelector
                    label="De"
                    items={accounts}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Nenhuma conta cadastrada."
                  />
                  <ChipSelector
                    label="Para"
                    items={accounts}
                    selectedId={toAccountId}
                    onSelect={setToAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Cadastre pelo menos duas contas para transferir."
                  />
                  {fieldError(formErrors.transfer) ? (
                    <Text style={formStyles.errorText}>{fieldError(formErrors.transfer)}</Text>
                  ) : null}
                  <Text style={styles.note}>
                    Não entra em gastos do mês — apenas move saldo entre suas contas.
                  </Text>
                </>
              );
            }
            if (key === 'income') {
              return (
                <View style={styles.modeSlotStack}>
                  <IncomeTypePicker
                    value={incomeType}
                    onChange={(type) => {
                      setIncomeType(type);
                      if (!incomeTypeSupportsInvestmentLink(type)) {
                        setSelectedInvestmentId(null);
                      }
                    }}
                  />
                  <AnimatedFormSection visible={showInvestmentLink}>
                    <ChipSelector
                      label="Investimento de origem (opcional)"
                      items={investments}
                      selectedId={selectedInvestmentId}
                      onSelect={(id) =>
                        setSelectedInvestmentId((prev) => (prev === id ? null : id))
                      }
                      renderLabel={(inv) => inv.name}
                      emptyMessage="Nenhum investimento ativo. Cadastre em Investimentos."
                    />
                    <Text style={styles.note}>
                      Vincule para rastrear proventos por ativo. Prefira lançamentos agregados
                      (ex.: Rendimentos Maio/2026), não um registro por dia.
                    </Text>
                  </AnimatedFormSection>
                  <ChipSelector
                    label="Conta destino"
                    items={accounts}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Nenhuma conta cadastrada."
                  />
                  {fieldError(formErrors.account) ? (
                    <Text style={formStyles.errorText}>{fieldError(formErrors.account)}</Text>
                  ) : null}
                </View>
              );
            }
            if (key === 'expense-account') {
              return (
                <>
                  <ChipSelector
                    label="Conta"
                    items={accounts}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Nenhuma conta cadastrada."
                  />
                  {fieldError(formErrors.account) ? (
                    <Text style={formStyles.errorText}>{fieldError(formErrors.account)}</Text>
                  ) : null}
                  {paymentMethod === 'pix' ? (
                    <Text style={styles.note}>PIX registra saída na conta selecionada.</Text>
                  ) : null}
                </>
              );
            }
            return (
              <>
          {lockCredit && (
            <View style={styles.typeToggle}>
              <Pressable
                onPress={() => setCreditPurchaseMode('new')}
                style={[
                  styles.typeBtn,
                  creditPurchaseMode === 'new' && styles.typeBtnTransfer,
                ]}
              >
                <Text
                  style={[
                    styles.typeBtnLabel,
                    creditPurchaseMode === 'new' && styles.typeBtnLabelTransfer,
                  ]}
                >
                  Compra nova
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCreditPurchaseMode('existing')}
                style={[
                  styles.typeBtn,
                  creditPurchaseMode === 'existing' && styles.typeBtnTransfer,
                ]}
              >
                <Text
                  style={[
                    styles.typeBtnLabel,
                    creditPurchaseMode === 'existing' && styles.typeBtnLabelTransfer,
                  ]}
                >
                  Parcelas anteriores
                </Text>
              </Pressable>
            </View>
          )}

          {!lockCredit && (
            <>
              <ChipSelector
                label="Cartão"
                items={cards}
                selectedId={selectedCardId}
                onSelect={setSelectedCardId}
                renderLabel={(c) => c.name}
                emptyMessage="Nenhum cartão ativo. Cadastre em Cartões."
              />
              {fieldError(formErrors.card) ? (
                <Text style={formStyles.errorText}>{fieldError(formErrors.card)}</Text>
              ) : null}
            </>
          )}

          <DateField
            label="Data da compra"
            value={purchaseDate}
            onChange={setPurchaseDate}
            touched={attempted}
            required
          />

          <AnimatedFormSection visible={creditPurchaseMode === 'new'}>
            <Pressable
              onPress={() => setIsInstallment((v) => !v)}
              style={styles.installmentToggle}
            >
              <View style={[styles.checkbox, isInstallment && styles.checkboxActive]}>
                {isInstallment && (
                  <MaterialIcons name="check" size={14} color={colors.background} />
                )}
              </View>
              <Text style={styles.installmentToggleLabel}>Compra parcelada</Text>
            </Pressable>

            <AnimatedFormSection visible={isInstallment}>
              <FormField
                label="Número de parcelas"
                error={fieldError(formErrors.installments)}
              >
                <FormInput
                  value={installments}
                  onChangeText={setInstallments}
                  keyboardType="number-pad"
                  placeholder="2"
                  error={fieldError(formErrors.installments)}
                />
              </FormField>
            </AnimatedFormSection>
          </AnimatedFormSection>

          <AnimatedFormSection visible={creditPurchaseMode === 'existing'}>
            <View style={styles.row}>
              <FormField label="Total parcelas" style={styles.flex1}>
                <FormInput
                  value={totalInstallments}
                  onChangeText={setTotalInstallments}
                  keyboardType="number-pad"
                />
              </FormField>
              <FormField label="Restantes" style={styles.flex1}>
                <FormInput
                  value={remainingInstallments}
                  onChangeText={setRemainingInstallments}
                  keyboardType="number-pad"
                />
              </FormField>
            </View>
            {fieldError(formErrors.installments) ? (
              <Text style={formStyles.errorText}>{fieldError(formErrors.installments)}</Text>
            ) : null}
            <Text style={styles.note}>
              Serão geradas apenas as parcelas futuras. Parcelas já pagas são ignoradas.
            </Text>
          </AnimatedFormSection>

          <AnimatedFormSection visible={Boolean(installmentPreview && creditPurchaseMode === 'new')}>
            {installmentPreview ? (
              <View style={styles.previewBox}>
                <Text style={styles.previewMain}>{installmentPreview.summaryLine}</Text>
                <Text style={styles.previewSub}>{installmentPreview.firstLine}</Text>
                {installmentPreview.count > 1 && (
                  <Text style={styles.previewNote}>
                    Cada parcela entra nos gastos do mês correspondente — não o valor total de uma vez.
                  </Text>
                )}
              </View>
            ) : null}
          </AnimatedFormSection>
              </>
            );
          }}
        />

        <FormField label="Valor (R$)" error={fieldError(formErrors.amount)}>
          <CurrencyInput
            valueCents={amountCents}
            onChangeCents={setAmountCents}
            returnKeyType="next"
            error={fieldError(formErrors.amount)}
          />
        </FormField>

        <FormField
          label={showTransfer ? 'Descrição (opcional)' : 'Descrição'}
          error={fieldError(formErrors.description)}
        >
          <FormInput
            value={description}
            onChangeText={setDescription}
            placeholder={
              showTransfer
                ? 'Ex: Reserva de emergência...'
                : showCredit
                  ? 'Ex: Notebook, Supermercado...'
                  : sheetMode === 'income'
                    ? INCOME_TYPE_PLACEHOLDERS[incomeType]
                    : 'Ex: Supermercado...'
            }
            returnKeyType="done"
            onSubmitEditing={handleCreate}
            error={fieldError(formErrors.description)}
          />
        </FormField>

        <AnimatedFormSection visible={showCategory}>
          <CategoryPicker value={categoryId} onChange={setCategoryId} />
        </AnimatedFormSection>

        <View style={styles.actions}>
          <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
          <Button
            label="Salvar"
            onPress={handleCreate}
            loading={loading}
            style={styles.flex1}
          />
        </View>
      </FormAnimatedLayout>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  modeSlotStack: { gap: spacing.md },
  sheetTitle: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: c.border,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  typeBtnIncome: { backgroundColor: c.income },
  typeBtnExpense: { backgroundColor: c.expense },
  typeBtnTransfer: { backgroundColor: c.primaryMuted },
  typeBtnLabel: { fontSize: font.sm, fontWeight: '600', color: c.textMuted },
  typeBtnLabelDark: { color: c.inkOnPrimary },
  typeBtnLabelLight: { color: c.inkOnDanger },
  typeBtnLabelTransfer: { color: c.primary },
  creditContext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: c.primaryMuted,
    borderRadius: radius.md,
  },
  creditContextText: { color: c.primary, fontSize: font.md, fontWeight: '600' },
  paymentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  paymentChip: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  paymentChipActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  paymentChipLabel: {
    flex: 1,
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  paymentChipLabelActive: { color: c.primary, fontWeight: '600' },
  fieldGroup: { gap: spacing.xs },
  inputLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '500' },
  emptyHint: { color: c.expense, fontSize: font.sm },
  warningHint: { color: c.expense, fontSize: font.sm },
  note: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  chipScroll: { flexGrow: 0 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    marginRight: spacing.sm,
  },
  chipActive: { backgroundColor: `${c.primary}22`, borderColor: c.primary },
  chipLabel: { color: c.textMuted, fontSize: font.md, fontWeight: '500' },
  chipLabelActive: { color: c.primary, fontWeight: '600' },
  installmentToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  installmentToggleLabel: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '500',
  },
  previewBox: {
    backgroundColor: c.primaryMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: `${c.primary}33`,
  },
  previewMain: { color: c.text, fontSize: font.md, fontWeight: '600' },
  previewSub: { color: c.primary, fontSize: font.sm, fontWeight: '500' },
  previewNote: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
});
}


