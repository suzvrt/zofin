import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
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
import { INCOME_TYPE_PLACEHOLDERS, type IncomeType } from '@/constants/income-type';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { getAccounts } from '@/services/accounts';
import { getFrequentCategories } from '@/services/category-usage';
import { getCreditCards } from '@/services/creditCards';
import {
  createFinancialEntry,
  validateCreateFinancialEntry,
  type CreateFinancialEntryInput,
  type FinancialEntryMode,
} from '@/services/financial/create-entry';
import { getInstallmentPreview } from '@/services/financial/installment-preview';
import { invalidateAfterTransactionWrite } from '@/services/transaction-cache-invalidation';
import type { Account, Category, CreditCard, TransactionType } from '@/types';
import type { CategoryIcon } from '@/types/categories';
import { todayIso } from '@/utils/date-input';
import { centsToReaisOrNull } from '@/utils/currency';
import { QrScanEntryLink } from '@/components/qr-scanner/QrScanEntryLink';

export type QuickEntryMode = TransactionType | 'transfer';
type SheetMode = QuickEntryMode;

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
  initialMode?: QuickEntryMode;
};

function ChipRow<T extends { id: number }>({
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
      <Text style={styles.fieldLabel}>{label}</Text>
      {items.length === 0 ? (
        <Text style={styles.emptyHint}>{emptyMessage}</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onSelect(item.id)}
              style={[styles.chip, selectedId === item.id && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, selectedId === item.id && styles.chipTextActive]}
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

export function QuickTransactionSheet({visible,
  onClose,
  onCreated,
  initialMode = 'expense',
}: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const { alert } = useConfirmDialog();
  const amountRef = useRef<TextInput>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [frequentCategories, setFrequentCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const [sheetMode, setSheetMode] = useState<SheetMode>('expense');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('debit_account');
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [amountCents, setAmountCents] = useState(0);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [incomeType, setIncomeType] = useState<IncomeType>('other');
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState('2');
  const [purchaseDate, setPurchaseDate] = useState(todayIso());
  const { attempted, markAttempted, resetAttempted, fieldError } = useFormValidation();

  useEffect(() => {
    if (!visible) return;
    const accs = getAccounts();
    const activeCards = getCreditCards(true);
    setAccounts(accs);
    setCards(activeCards);
    setFrequentCategories(getFrequentCategories(6));

    if (accs.length > 0) {
      setSelectedAccountId((prev) => prev ?? accs[0].id);
      setToAccountId((prev) => (prev ?? (accs[1]?.id ?? accs[0].id)));
    }
    if (activeCards.length > 0) {
      setSelectedCardId((prev) => prev ?? activeCards[0].id);
    }

    const mode = initialMode;
    setSheetMode(mode);
    setPaymentMethod('debit_account');
    setShowMore(false);
    setAmountCents(0);
    setDescription('');
    setCategoryId(null);
    setIncomeType('other');
    setIsInstallment(false);
    setInstallments('2');
    setPurchaseDate(todayIso());
    resetAttempted();

    const focusTimer = setTimeout(() => amountRef.current?.focus(), 280);
    return () => clearTimeout(focusTimer);
  }, [visible, initialMode]);

  function handleClose() {
    Keyboard.dismiss();
    onClose();
  }

  function changeMode(mode: SheetMode) {
    setSheetMode(mode);
    if (mode === 'expense') {
      setPaymentMethod('debit_account');
    }
  }

  function changePaymentMethod(method: PaymentMethod) {
    setPaymentMethod(method);
  }

  const parsedAmount = centsToReaisOrNull(amountCents);
  const installmentCount = isInstallment ? Math.max(2, parseInt(installments, 10) || 2) : 1;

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

  const showPayment = sheetMode === 'expense';
  const showCredit = sheetMode === 'expense' && requiresCreditCard(paymentMethod);
  const showCategory = sheetMode === 'expense';
  const showTransfer = sheetMode === 'transfer';
  const showFrequentCategories = showCategory && frequentCategories.length > 0;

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
      errors.amount = 'Informe o valor';
    }
    if (sheetMode !== 'transfer' && !description.trim()) {
      errors.description = 'Informe uma descrição';
    }
    if (sheetMode === 'transfer') {
      if (!selectedAccountId || !toAccountId) {
        errors.transfer = 'Selecione as contas';
      } else if (selectedAccountId === toAccountId) {
        errors.transfer = 'Contas diferentes';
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
    if (showCredit && isInstallment) {
      const n = parseInt(installments, 10);
      if (!n || n < 2) errors.installments = 'Mínimo 2 parcelas';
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
    isInstallment,
    installments,
  ]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function buildInput(): CreateFinancialEntryInput | null {
    if (parsedAmount === null) return null;
    const mode = sheetMode as FinancialEntryMode;
    return {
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
        requiresCreditCard(paymentMethod) ? installmentCount : undefined,
      purchaseDate: requiresCreditCard(paymentMethod) ? purchaseDate : undefined,
      incomeType: sheetMode === 'income' ? incomeType : undefined,
    };
  }

  function handleCreate() {
    markAttempted();
    if (hasFormErrors || parsedAmount === null) return;

    const input = buildInput();
    if (!input) return;

    const validationError = validateCreateFinancialEntry(input);
    if (validationError) {
      alert({
        title: 'Atenção',
        message: validationError,
        variant: 'info',
      });
      return;
    }

    setLoading(true);
    try {
      createFinancialEntry(input);
      Keyboard.dismiss();
      onClose();
      invalidateAfterTransactionWrite();
      onCreated();
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppBottomSheet visible={visible} onClose={handleClose}>
      <FormAnimatedLayout style={styles.content}>
        <Text style={styles.title}>Lançamento rápido</Text>

        {sheetMode === 'expense' && (
          <QrScanEntryLink onBeforeNavigate={handleClose} />
        )}

        <View style={styles.modeRow}>
          {(
            [
              { mode: 'expense' as const, label: 'Gasto', icon: 'arrow-upward' as const },
              { mode: 'income' as const, label: 'Receita', icon: 'arrow-downward' as const },
              { mode: 'transfer' as const, label: 'Transferir', icon: 'swap-horiz' as const },
            ] as const
          ).map((item) => {
            const active = sheetMode === item.mode;
            return (
              <Pressable
                key={item.mode}
                onPress={() => changeMode(item.mode)}
                style={[styles.modePill, active && styles.modePillActive]}
              >
                <MaterialIcons
                  name={item.icon}
                  size={14}
                  color={active ? colors.primary : colors.textMuted}
                />
                <Text style={[styles.modePillLabel, active && styles.modePillLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FormField label="Valor (R$)" error={fieldError(formErrors.amount)}>
          <CurrencyInput
            ref={amountRef}
            valueCents={amountCents}
            onChangeCents={setAmountCents}
            returnKeyType="next"
            style={styles.amountInput}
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
                ? 'Ex: Reserva...'
                : sheetMode === 'income'
                  ? INCOME_TYPE_PLACEHOLDERS[incomeType]
                  : showCredit
                    ? 'Ex: Mercado, Delivery...'
                    : 'Ex: Mercado, Transporte...'
            }
            returnKeyType="done"
            onSubmitEditing={handleCreate}
            error={fieldError(formErrors.description)}
          />
        </FormField>

        <AnimatedFormSection visible={showPayment}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Pagamento</Text>
            <View style={styles.paymentRow}>
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <Pressable
                    key={method}
                    onPress={() => changePaymentMethod(method)}
                    style={[styles.payBtn, active && styles.payBtnActive]}
                    accessibilityLabel={PAYMENT_METHOD_LABELS[method]}
                  >
                    <MaterialIcons
                      name={PAYMENT_METHOD_ICONS[method]}
                      size={18}
                      color={active ? colors.primary : colors.textMuted}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </AnimatedFormSection>

        <AnimatedFormSection visible={showFrequentCategories}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Usadas recentemente</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {frequentCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId((prev) => (prev === cat.id ? null : cat.id))}
                  style={[styles.catChip, categoryId === cat.id && styles.catChipActive]}
                >
                  <CategoryIconBadge icon={cat.icon} />
                  <Text
                    style={[
                      styles.catChipLabel,
                      categoryId === cat.id && styles.catChipLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </AnimatedFormSection>

        <AnimatedFormModeSlot
          slotKey={getTransactionFormSlotKey(sheetMode, paymentMethod)}
          render={(key) => {
            if (key === 'transfer') {
              return (
                <>
                  <ChipRow
                    label="De"
                    items={accounts}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Cadastre uma conta."
                  />
                  <ChipRow
                    label="Para"
                    items={accounts}
                    selectedId={toAccountId}
                    onSelect={setToAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Cadastre outra conta."
                  />
                  {fieldError(formErrors.transfer) ? (
                    <Text style={formStyles.errorText}>{fieldError(formErrors.transfer)}</Text>
                  ) : null}
                </>
              );
            }
            if (key === 'income') {
              return (
                <>
                  <ChipRow
                    label="Conta"
                    items={accounts}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Nenhuma conta."
                  />
                  {fieldError(formErrors.account) ? (
                    <Text style={formStyles.errorText}>{fieldError(formErrors.account)}</Text>
                  ) : null}
                </>
              );
            }
            if (key === 'expense-account') {
              return (
                <>
                  <ChipRow
                    label="Conta"
                    items={accounts}
                    selectedId={selectedAccountId}
                    onSelect={setSelectedAccountId}
                    renderLabel={(a) => a.name}
                    emptyMessage="Nenhuma conta."
                  />
                  {fieldError(formErrors.account) ? (
                    <Text style={formStyles.errorText}>{fieldError(formErrors.account)}</Text>
                  ) : null}
                </>
              );
            }
            return (
              <>
                <ChipRow
                  label="Cartão"
                  items={cards}
                  selectedId={selectedCardId}
                  onSelect={setSelectedCardId}
                  renderLabel={(c) => c.name}
                  emptyMessage="Nenhum cartão ativo."
                />
                {fieldError(formErrors.card) ? (
                  <Text style={formStyles.errorText}>{fieldError(formErrors.card)}</Text>
                ) : null}
              </>
            );
          }}
        />

        <Pressable
          onPress={() => setShowMore((v) => !v)}
          style={styles.moreToggle}
        >
          <Text style={styles.moreToggleLabel}>
            {showMore ? 'Menos opções' : 'Mais opções'}
          </Text>
          <MaterialIcons
            name={showMore ? 'expand-less' : 'expand-more'}
            size={20}
            color={colors.textMuted}
          />
        </Pressable>

        <AnimatedFormSection visible={showMore}>
          <View style={styles.moreBlock}>
            {showCategory && (
              <CategoryPicker value={categoryId} onChange={setCategoryId} />
            )}

            {showCredit && (
              <>
                <DateField
                  label="Data da compra"
                  value={purchaseDate}
                  onChange={setPurchaseDate}
                  touched={attempted}
                />
                <Pressable
                  onPress={() => setIsInstallment((v) => !v)}
                  style={styles.installmentRow}
                >
                  <View style={[styles.checkbox, isInstallment && styles.checkboxOn]}>
                    {isInstallment && (
                      <MaterialIcons name="check" size={14} color={colors.background} />
                    )}
                  </View>
                  <Text style={styles.installmentLabel}>Parcelado</Text>
                </Pressable>
                <AnimatedFormSection visible={isInstallment}>
                  <FormField
                    label="Parcelas"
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
                {installmentPreview && (
                  <Text style={styles.previewText}>{installmentPreview.summaryLine}</Text>
                )}
              </>
            )}

            {sheetMode === 'income' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Tipo de receita</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {(
                    [
                      ['salary', 'Salário'],
                      ['other', 'Outro'],
                      ['cashback', 'Cashback'],
                      ['refund', 'Reembolso'],
                    ] as const
                  ).map(([type, label]) => (
                    <Pressable
                      key={type}
                      onPress={() => setIncomeType(type)}
                      style={[
                        styles.chip,
                        incomeType === type && styles.chipActive,
                        { marginRight: spacing.sm },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          incomeType === type && styles.chipTextActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </AnimatedFormSection>

        <Button label="Salvar" onPress={handleCreate} loading={loading} />
        <Button label="Cancelar" onPress={handleClose} variant="ghost" />
      </FormAnimatedLayout>
    </AppBottomSheet>
  );
}

function CategoryIconBadge({ icon }: { icon: CategoryIcon | null }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.catIcon}>
      <MaterialIcons name={icon ?? 'category'} size={14} color={colors.textMuted} />
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  title: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  modePillActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  modePillLabel: {
    fontSize: font.sm,
    fontWeight: '600',
    color: c.textMuted,
  },
  modePillLabelActive: {
    color: c.primary,
  },
  amountInput: {
    fontSize: font.xxl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  fieldGroup: { gap: spacing.xs },
  fieldLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  emptyHint: { color: c.textSubtle, fontSize: font.sm },
  paymentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  payBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  payBtnActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    marginRight: spacing.sm,
    maxWidth: 140,
  },
  catChipActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  catChipLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    flexShrink: 1,
  },
  catChipLabelActive: {
    color: c.primary,
    fontWeight: '600',
  },
  catIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  chipActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  chipText: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  chipTextActive: {
    color: c.primary,
    fontWeight: '600',
  },
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  moreToggleLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  moreBlock: { gap: spacing.md },
  installmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  checkboxOn: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  installmentLabel: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '500',
  },
  previewText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '500',
  },
});
}


