import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  LayoutAnimation,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
import { DateField } from '@/components/form/DateField';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import {
  TabListSkeletonHeader,
  TabListSkeletonRow,
  skeletonListKeys,
} from '@/components/Skeleton';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import { loadBillsTabCache, type BillsTabCache } from '@/services/tab-prefetch';
import { CycleObligationsSection } from '@/components/bills/CycleObligationsSection';
import { PayableGroupSection, type PayableGroupEntry } from '@/components/bills/PayableGroupSection';
import { TemplateGroupSection } from '@/components/bills/TemplateGroupSection';
import { FAB } from '@/components/FAB';
import { TabScreenHeader } from '@/components/navigation/TabScreenHeader';
import { tabScreenTitleBlock } from '@/constants/tab-screen-layout';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useMainTabScreenLayout } from '@/hooks/useMainTabScreenLayout';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { useDeletePayableInstance } from '@/hooks/useDeletePayableInstance';
import { useUndoPayablePayment } from '@/hooks/useUndoPayablePayment';
import { haptic } from '@/utils/haptics';
import {
  getRecurringBillInstance,
  updateInstanceAmount,
  updateInstanceDueDate,
  updateInstanceNotes,
} from '@/services/recurring-bill-instances';
import {
  createRecurringBillTemplate,
  deleteRecurringBillTemplate,
  updateRecurringBillTemplate,
} from '@/services/recurring-bill-templates';
import { getInvoice } from '@/services/invoices';
import { payPayableItem } from '@/services/payables';
import type { PaymentSettlementType } from '@/constants/payment-settlement';
import { formatBillPaymentLabel } from '@/constants/payment-settlement';
import { syncPayablesDebounced } from '@/services/payable-sync-debounced';
import { syncPayables } from '@/services/payable-sync';
import { getSalaryCycleDashboard } from '@/services/salary-cycle';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';
import { Account, CreditCard, PayableItem, PayablesDashboard } from '@/types';
import type {
  RecurrenceType,
  RecurringBillInstance,
  RecurringBillInstanceStatus,
  RecurringBillTemplate,
  RecurringBillType,
} from '@/types/recurring-bills';
import { formatBillCompetenceLabel } from '@/utils/recurrence-helpers';
import { formatCurrency, formatFullDate } from '@/utils/format';
import { centsToReais, centsToReaisOrNull, reaisToCents } from '@/utils/currency';
import { parseDay } from '@/utils/parse';

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

const UPCOMING_PREVIEW_COUNT = 5;

type BillPaySource = 'bank_account' | 'credit_card';

type ListItem =
  | {
      kind: 'payable-group';
      title: string;
      count: number;
      payables: PayableGroupEntry[];
      toggle?: { showAll: boolean; hiddenCount: number };
    }
  | { kind: 'template-group'; templates: RecurringBillTemplate[] };

const EMPTY_DASHBOARD: PayablesDashboard = {
  upcoming: [],
  overdue: [],
  recentlyPaid: [],
  pendingCount: 0,
};

export default function BillsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { focusPayableId } = useLocalSearchParams<{ focusPayableId?: string }>();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useMainTabScreenLayout();
  const { confirm, alert } = useConfirmDialog();
  const initial = getTabCache<BillsTabCache>('bills');
  const [dashboard, setDashboard] = useState<PayablesDashboard>(
    initial?.dashboard ?? EMPTY_DASHBOARD
  );
  const [templates, setTemplates] = useState<RecurringBillTemplate[]>(
    initial?.templates ?? []
  );
  const [accounts, setAccounts] = useState<Account[]>(initial?.accounts ?? []);
  const [creditCards, setCreditCards] = useState<CreditCard[]>(initial?.creditCards ?? []);

  const [templateSheet, setTemplateSheet] = useState(false);
  const [paySheet, setPaySheet] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<RecurringBillTemplate | null>(null);
  const [payingInstance, setPayingInstance] = useState<RecurringBillInstance | null>(null);
  const [payingPayable, setPayingPayable] = useState<PayableItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [upcomingShowAll, setUpcomingShowAll] = useState(false);
  const [cycleDashboard, setCycleDashboard] = useState<SalaryCycleDashboard>(() =>
    getSalaryCycleDashboard()
  );

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [billType, setBillType] = useState<RecurringBillType>('fixed');
  const [defaultAmountCents, setDefaultAmountCents] = useState(0);
  const [recurrence, setRecurrence] = useState<RecurrenceType>('monthly');
  const [dueDay, setDueDay] = useState('10');
  const [accountId, setAccountId] = useState<number | null>(null);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderDays, setReminderDays] = useState('1');
  const [active, setActive] = useState(true);
  const [defaultCategoryId, setDefaultCategoryId] = useState<number | null>(null);

  const [payAccountId, setPayAccountId] = useState<number | null>(null);
  const [paySource, setPaySource] = useState<BillPaySource>('bank_account');
  const [payCreditCardId, setPayCreditCardId] = useState<number | null>(null);
  const [editAmountCents, setEditAmountCents] = useState(0);
  const [editDueDate, setEditDueDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const templateValidation = useFormValidation();
  const payValidation = useFormValidation();

  const applyBillsCache = useCallback((next: BillsTabCache) => {
    setDashboard(next.dashboard);
    setTemplates(next.templates);
    setAccounts(next.accounts);
    setCreditCards(next.creditCards);
    setCycleDashboard(getSalaryCycleDashboard());
  }, []);

  const refresh = useCallback(async () => {
    const syncThenApply = () => {
      const next = loadBillsTabCache();
      setTabCache('bills', next);
      applyBillsCache(next);
      const accs = next.accounts;
      const cards = next.creditCards;
      if (accs.length > 0 && payAccountId === null) setPayAccountId(accs[0].id);
      if (cards.length > 0 && payCreditCardId === null) {
        setPayCreditCardId(cards[0].id);
      }
    };
    syncThenApply();
    await syncPayablesDebounced();
    syncThenApply();
  }, [applyBillsCache, payAccountId, payCreditCardId]);

  const { showPlaceholder } = useTabScreenFocus('bills', refresh);

  const applyDashboard = useCallback(() => {
    const next = loadBillsTabCache();
    setTabCache('bills', next);
    applyBillsCache(next);
  }, [applyBillsCache]);

  const refreshPayables = useCallback(() => {
    setPaySheet(false);
    setPayingPayable(null);
    setPayingInstance(null);
    applyDashboard();
    void syncPayables().then(applyDashboard);
  }, [applyDashboard]);

  const { promptUndoPayment } = useUndoPayablePayment(refreshPayables);
  const { promptDeleteInstance } = useDeletePayableInstance(refreshPayables);

  const cyclePayableIds = useMemo(
    () => new Set(cycleDashboard.obligationsUntilNextPay.map((p) => p.id)),
    [cycleDashboard.obligationsUntilNextPay]
  );

  const excludeCycle = useCallback(
    (items: PayableItem[]) => items.filter((p) => !cyclePayableIds.has(p.id)),
    [cyclePayableIds]
  );

  const overdueOutsideCycle = useMemo(
    () => excludeCycle(dashboard.overdue),
    [dashboard.overdue, excludeCycle]
  );
  const upcomingOutsideCycle = useMemo(
    () => excludeCycle(dashboard.upcoming),
    [dashboard.upcoming, excludeCycle]
  );
  const paidOutsideCycle = useMemo(
    () => excludeCycle(dashboard.recentlyPaid),
    [dashboard.recentlyPaid, excludeCycle]
  );

  useEffect(() => {
    if (upcomingOutsideCycle.length <= UPCOMING_PREVIEW_COUNT) {
      setUpcomingShowAll(false);
    }
  }, [upcomingOutsideCycle.length]);

  const billsItems: ListItem[] = [];
  if (overdueOutsideCycle.length > 0) {
    billsItems.push({
      kind: 'payable-group',
      title: 'Vencidas',
      count: overdueOutsideCycle.length,
      payables: overdueOutsideCycle.map((payable) => ({ payable })),
    });
  }
  if (upcomingOutsideCycle.length > 0) {
    const upcomingTotal = upcomingOutsideCycle.length;
    const hasMoreUpcoming = upcomingTotal > UPCOMING_PREVIEW_COUNT;
    const visibleUpcoming = upcomingShowAll
      ? upcomingOutsideCycle
      : upcomingOutsideCycle.slice(0, UPCOMING_PREVIEW_COUNT);

    billsItems.push({
      kind: 'payable-group',
      title: 'Próximos pagamentos',
      count: upcomingTotal,
      payables: visibleUpcoming.map((payable, index) => {
        const isBeyondPreview = upcomingShowAll && index >= UPCOMING_PREVIEW_COUNT;
        return {
          payable,
          animateEnter: isBeyondPreview,
          enterIndex: isBeyondPreview ? index - UPCOMING_PREVIEW_COUNT : undefined,
        };
      }),
      toggle: hasMoreUpcoming
        ? {
            showAll: !upcomingShowAll,
            hiddenCount: upcomingTotal - UPCOMING_PREVIEW_COUNT,
          }
        : undefined,
    });
  }
  if (paidOutsideCycle.length > 0) {
    billsItems.push({
      kind: 'payable-group',
      title: 'Pagas recentemente',
      count: paidOutsideCycle.length,
      payables: paidOutsideCycle.map((payable) => ({ payable })),
    });
  }
  if (templates.length > 0) {
    billsItems.push({ kind: 'template-group', templates });
  }

  function resetTemplateForm() {
    setName('');
    setDescription('');
    setBillType('fixed');
    setDefaultAmountCents(0);
    setRecurrence('monthly');
    setDueDay('10');
    setRemindersEnabled(true);
    setReminderDays('1');
    setActive(true);
    setDefaultCategoryId(null);
    if (accounts.length > 0) setAccountId(accounts[0].id);
  }

  const templateFormErrors = useMemo(() => {
    const errors: { name?: string; dueDay?: string; defaultAmount?: string } = {};
    if (!name.trim()) errors.name = 'Campo obrigatório';
    if (parseDay(dueDay) === null) {
      errors.dueDay = dueDay.trim() ? 'Dia inválido (1–31)' : 'Campo obrigatório';
    }
    if (billType === 'fixed') {
      if (defaultAmountCents <= 0) {
        errors.defaultAmount = 'Campo obrigatório';
      }
    }
    return errors;
  }, [name, dueDay, billType, defaultAmountCents]);

  const hasTemplateFormErrors = Object.keys(templateFormErrors).length > 0;

  const payFormErrors = useMemo(() => {
    const errors: { amount?: string; account?: string; creditCard?: string } =
      {};
    const payingBillNeedsAmount =
      payingPayable?.sourceType === 'recurring_bill' &&
      payingInstance != null &&
      payingInstance.status !== 'paid' &&
      (payingInstance.billType === 'variable' || payingInstance.billType === 'fixed');

    if (payingBillNeedsAmount && editAmountCents <= 0) {
      errors.amount = 'Campo obrigatório';
    }

    if (
      payingPayable?.sourceType === 'credit_card_invoice' &&
      payingPayable.status !== 'paid' &&
      editAmountCents <= 0
    ) {
      errors.amount = 'Campo obrigatório';
    }
    const payingRecurringBill =
      payingPayable?.sourceType === 'recurring_bill' &&
      payingInstance != null &&
      payingInstance.status !== 'paid';

    if (payingPayable?.sourceType === 'credit_card_invoice') {
      if (!payAccountId) errors.account = 'Selecione uma conta';
    } else if (payingRecurringBill) {
      if (paySource === 'bank_account' && !payAccountId) {
        errors.account = 'Selecione uma conta';
      }
      if (paySource === 'credit_card' && !payCreditCardId) {
        errors.creditCard = 'Selecione um cartão';
      }
    }
    return errors;
  }, [
    payingInstance,
    editAmountCents,
    payingPayable,
    payAccountId,
    paySource,
    payCreditCardId,
  ]);

  const hasPayFormErrors = Object.keys(payFormErrors).length > 0;

  function openCreateTemplate() {
    setEditingTemplate(null);
    resetTemplateForm();
    templateValidation.resetAttempted();
    setTemplateSheet(true);
  }

  function openEditTemplate(t: RecurringBillTemplate) {
    setEditingTemplate(t);
    setName(t.name);
    setDescription(t.description ?? '');
    setBillType(t.billType);
    setDefaultAmountCents(
      t.defaultAmount != null ? reaisToCents(t.defaultAmount) : 0
    );
    setRecurrence(t.recurrence);
    setDueDay(String(t.dueDay));
    setAccountId(t.accountId);
    setRemindersEnabled(t.remindersEnabled);
    setReminderDays(String(t.reminderDaysBefore));
    setActive(t.active);
    setDefaultCategoryId(t.defaultCategoryId);
    templateValidation.resetAttempted();
    setTemplateSheet(true);
  }

  function openPay(payable: PayableItem) {
    payValidation.resetAttempted();
    setPayingPayable(payable);

    if (payable.sourceType === 'credit_card_invoice') {
      const invoice = getInvoice(payable.sourceId);
      const balance = invoice?.balanceDue ?? payable.amount;
      setEditAmountCents(balance > 0 ? reaisToCents(balance) : 0);
      setPayAccountId(payable.accountId ?? accounts[0]?.id ?? null);
      setPaySheet(true);
      return;
    }

    const instance = getRecurringBillInstance(payable.sourceId);
    if (!instance) return;

    setPayingInstance(instance);
    setEditAmountCents(instance.amount > 0 ? reaisToCents(instance.amount) : 0);
    setEditDueDate(instance.dueDate);
    setEditNotes(instance.notes ?? '');
    const tpl = templates.find((t) => t.id === instance.templateId);
    setPayAccountId(
      instance.accountId ?? tpl?.accountId ?? (accounts[0]?.id ?? null)
    );
    setPaySource('bank_account');
    setPayCreditCardId(creditCards[0]?.id ?? null);
    setPaySheet(true);
  }

  const allPayablesForFocus = useMemo(
    () => [
      ...cycleDashboard.obligationsUntilNextPay,
      ...dashboard.overdue,
      ...dashboard.upcoming,
      ...dashboard.recentlyPaid,
    ],
    [cycleDashboard.obligationsUntilNextPay, dashboard]
  );

  const focusId = Array.isArray(focusPayableId)
    ? focusPayableId[0]
    : focusPayableId;

  useEffect(() => {
    if (!focusId || showPlaceholder) return;
    const target = allPayablesForFocus.find((p) => p.id === focusId);
    if (target) openPay(target);
  }, [focusId, showPlaceholder, allPayablesForFocus]);

  async function applyInstanceEdits(instance: RecurringBillInstance): Promise<void> {
    const parsedDue = editDueDate;
    if (!parsedDue || Number.isNaN(new Date(parsedDue).getTime())) {
      throw new Error('Data de vencimento inválida.');
    }

    const newDue = new Date(parsedDue);
    newDue.setHours(0, 0, 0, 0);
    const oldDue = new Date(instance.dueDate);
    oldDue.setHours(0, 0, 0, 0);
    if (newDue.getTime() !== oldDue.getTime()) {
      await updateInstanceDueDate(instance.id, parsedDue);
    }

    if (instance.billType === 'variable' || instance.billType === 'fixed') {
      const amount = centsToReaisOrNull(editAmountCents);
      if (amount == null || amount <= 0) {
        throw new Error('Informe um valor válido.');
      }
      if (amount !== instance.amount) {
        updateInstanceAmount(instance.id, amount);
      }
    }

    const notes = editNotes.trim() || null;
    if (notes !== (instance.notes ?? '')) {
      updateInstanceNotes(instance.id, notes);
    }
  }

  async function handleSaveInstance() {
    if (!payingInstance || payingInstance.status === 'paid') return;

    setLoading(true);
    try {
      await applyInstanceEdits(payingInstance);
      haptic.light();
      Keyboard.dismiss();
      setPaySheet(false);
      refresh();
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

  function handleSaveTemplate() {
    templateValidation.markAttempted();
    if (hasTemplateFormErrors) return;

    const day = parseDay(dueDay)!;
    const input = {
      name: name.trim(),
      description: description.trim() || null,
      billType,
      defaultAmount:
        defaultAmountCents > 0 ? centsToReais(defaultAmountCents) : null,
      recurrence,
      dueDay: day,
      accountId,
      defaultCategoryId,
      remindersEnabled,
      reminderDaysBefore: parseInt(reminderDays, 10) || 1,
      active,
    };

    setLoading(true);
    try {
      if (editingTemplate) {
        updateRecurringBillTemplate(editingTemplate.id, input);
      } else {
        createRecurringBillTemplate(input);
      }
      Keyboard.dismiss();
      setTemplateSheet(false);
      refresh();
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

  async function handlePay() {
    payValidation.markAttempted();
    if (hasPayFormErrors) return;

    if (payingPayable?.sourceType === 'credit_card_invoice') {
      setLoading(true);
      try {
        payPayableItem('credit_card_invoice', payingPayable.sourceId, {
          accountId: payAccountId ?? undefined,
          paymentAmount: centsToReais(editAmountCents),
        });
        haptic.medium();
        Keyboard.dismiss();
        setPaySheet(false);
        setPayingPayable(null);
        refresh();
      } catch (e) {
        alert({
          title: 'Erro',
          message: e instanceof Error ? e.message : 'Não foi possível pagar.',
          variant: 'error',
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!payingInstance) return;

    setLoading(true);
    try {
      await applyInstanceEdits(payingInstance);

      const settlementType: PaymentSettlementType =
        paySource === 'credit_card' ? 'credit_card' : 'debit_account';

      payPayableItem('recurring_bill', payingInstance.id, {
        settlementType,
        accountId: payAccountId ?? undefined,
        creditCardId: payCreditCardId ?? undefined,
      });
      haptic.medium();
      Keyboard.dismiss();
      setPaySheet(false);
      setPayingPayable(null);
      refresh();
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível pagar.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  function handleDeleteTemplate(t: RecurringBillTemplate) {
    confirm({
      title: 'Excluir',
      message: `Remover "${t.name}"?`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        try {
          deleteRecurringBillTemplate(t.id);
          refresh();
        } catch (e) {
          alert({
            title: 'Erro',
            message: e instanceof Error ? e.message : 'Não foi possível excluir.',
            variant: 'error',
          });
        }
      },
    });
  }

  const hasCycleObligations =
    cycleDashboard.configured &&
    cycleDashboard.obligationsUntilNextPay.length > 0;
  const isEmpty =
    !hasCycleObligations &&
    overdueOutsideCycle.length === 0 &&
    upcomingOutsideCycle.length === 0 &&
    paidOutsideCycle.length === 0 &&
    templates.length === 0;

  const isSkeleton = showPlaceholder && isEmpty;
  const flatListData: (ListItem | string)[] = isSkeleton ? skeletonListKeys(5) : billsItems;

  return (
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={[tabLayout.listStyle, listStyle]}
        data={flatListData}
        {...tabLayout.flatListProps}
        keyExtractor={(item) => {
          if (isSkeleton) return item as string;
          const row = item as ListItem;
          if (row.kind === 'payable-group') return `payable-group-${row.title}`;
          return 'template-group';
        }}
        contentContainerStyle={tabLayout.contentContainerStyle}
        ListHeaderComponent={
          isSkeleton ? (
            <TabListSkeletonHeader variant="bills" />
          ) : (
            <>
              <TabScreenHeader
                title="Compromissos"
                subtitle="Obrigações do ciclo, contas recorrentes e faturas"
              />
              <CycleObligationsSection
                dashboard={cycleDashboard}
                onPressItem={openPay}
                showOtherDivider={
                  overdueOutsideCycle.length > 0 ||
                  upcomingOutsideCycle.length > 0 ||
                  paidOutsideCycle.length > 0 ||
                  templates.length > 0
                }
              />
            </>
          )
        }
        renderItem={({ item }) => {
          if (isSkeleton) return <TabListSkeletonRow variant="list" />;
          const row = item as ListItem;
          if (row.kind === 'payable-group') {
            return (
              <PayableGroupSection
                title={row.title}
                count={row.count}
                payables={row.payables}
                toggle={
                  row.toggle
                    ? {
                        ...row.toggle,
                        onPress: () => {
                          haptic.light();
                          animateListLayout();
                          setUpcomingShowAll(row.toggle!.showAll);
                        },
                      }
                    : undefined
                }
                onPay={openPay}
                onPress={openPay}
                onUndo={promptUndoPayment}
                onDelete={promptDeleteInstance}
              />
            );
          }
          return (
            <TemplateGroupSection
              templates={row.templates}
              onPress={openEditTemplate}
              onDelete={handleDeleteTemplate}
            />
          );
        }}
        ItemSeparatorComponent={() => null}
        ListEmptyComponent={
          isSkeleton ? null : (
            <EmptyState
              icon="payments"
              message="Nenhum pagamento pendente"
              subtitle='Toque em "+" para criar contas recorrentes'
            />
          )
        }
      />

      {!isEmpty && <FAB onPress={openCreateTemplate} />}

      {isEmpty && (
        <View style={styles.emptyFab}>
          <Button label="Criar conta recorrente" onPress={openCreateTemplate} />
        </View>
      )}

      <AppBottomSheet visible={templateSheet} onClose={() => setTemplateSheet(false)}>
        <View style={styles.sheetContent}>
            <Text style={styles.sheetTitle}>
              {editingTemplate ? 'Editar template' : 'Nova conta recorrente'}
            </Text>

            <FormField label="Nome" error={templateValidation.fieldError(templateFormErrors.name)}>
              <FormInput
                value={name}
                onChangeText={setName}
                placeholder="Ex: Internet, Aluguel"
                error={templateValidation.fieldError(templateFormErrors.name)}
              />
            </FormField>

            <FormField label="Descrição (opcional)">
              <FormInput value={description} onChangeText={setDescription} />
            </FormField>

            <FormField label="Tipo">
              <View style={styles.chipRow}>
                <Chip
                  label="Fixa"
                  selected={billType === 'fixed'}
                  onPress={() => setBillType('fixed')}
                />
                <Chip
                  label="Variável"
                  selected={billType === 'variable'}
                  onPress={() => setBillType('variable')}
                />
              </View>
            </FormField>

            <FormField
              label={
                billType === 'fixed' ? 'Valor padrão' : 'Valor estimado (opcional)'
              }
              error={templateValidation.fieldError(templateFormErrors.defaultAmount)}
            >
              <CurrencyInput
                valueCents={defaultAmountCents}
                onChangeCents={setDefaultAmountCents}
                error={templateValidation.fieldError(templateFormErrors.defaultAmount)}
              />
            </FormField>

            <FormField label="Recorrência">
              <View style={styles.chipRow}>
                {(['monthly', 'yearly', 'none'] as RecurrenceType[]).map((r) => (
                  <Chip
                    key={r}
                    label={
                      r === 'monthly' ? 'Mensal' : r === 'yearly' ? 'Anual' : 'Única'
                    }
                    selected={recurrence === r}
                    onPress={() => setRecurrence(r)}
                  />
                ))}
              </View>
            </FormField>

            <FormField
              label="Dia de vencimento"
              error={templateValidation.fieldError(templateFormErrors.dueDay)}
            >
              <FormInput
                value={dueDay}
                onChangeText={setDueDay}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="10"
                error={templateValidation.fieldError(templateFormErrors.dueDay)}
              />
            </FormField>

            <FormField label="Conta de pagamento (opcional)">
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  <Chip
                    label="Nenhuma"
                    selected={accountId === null}
                    onPress={() => setAccountId(null)}
                  />
                  {accounts.map((a) => (
                    <Chip
                      key={a.id}
                      label={a.name}
                      selected={accountId === a.id}
                      onPress={() => setAccountId(a.id)}
                    />
                  ))}
                </View>
              </ScrollView>
            </FormField>

            <CategoryPicker
              value={defaultCategoryId}
              onChange={setDefaultCategoryId}
              label="Categoria padrão (opcional)"
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Lembretes</Text>
              <Switch
                value={remindersEnabled}
                onValueChange={setRemindersEnabled}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            {remindersEnabled && (
              <FormField label="Dias de antecedência">
                <View style={styles.chipRow}>
                  {['0', '1', '3', '7'].map((d) => (
                    <Chip
                      key={d}
                      label={d === '0' ? 'No dia' : `${d}d antes`}
                      selected={reminderDays === d}
                      onPress={() => setReminderDays(d)}
                    />
                  ))}
                </View>
              </FormField>
            )}

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Ativo</Text>
              <Switch
                value={active}
                onValueChange={setActive}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <Button
              label={editingTemplate ? 'Salvar' : 'Criar'}
              onPress={handleSaveTemplate}
              loading={loading}
            />
        </View>
      </AppBottomSheet>

      <AppBottomSheet
        visible={paySheet}
        onClose={() => {
          setPaySheet(false);
          setPayingPayable(null);
        }}
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            {payingPayable?.sourceType === 'credit_card_invoice'
              ? payingPayable.title
              : (payingInstance?.templateName ?? 'Pagar')}
          </Text>
          {payingPayable?.sourceType === 'credit_card_invoice' && payingPayable.subtitle && (
            <Text style={styles.sheetSubtitle}>{payingPayable.subtitle}</Text>
          )}
          {payingInstance && payingPayable?.sourceType === 'recurring_bill' && (
            <Text style={styles.sheetSubtitle}>
              {formatBillCompetenceLabel(
                payingInstance.competence,
                templates.find((t) => t.id === payingInstance.templateId)
                  ?.recurrence ?? 'monthly'
              )}
            </Text>
          )}

          {payingPayable?.sourceType === 'credit_card_invoice' && payingPayable && (
            <>
              <Text style={styles.readOnlyValue}>
                Vence {formatFullDate(payingPayable.dueDate)}
              </Text>
              {payingPayable.paymentDetail ? (
                <Text style={styles.fieldHint}>{payingPayable.paymentDetail}</Text>
              ) : null}
              {payingPayable.status !== 'paid' ? (
                <>
                  {(() => {
                    const inv = getInvoice(payingPayable.sourceId);
                    const total = inv?.totalAmount ?? payingPayable.amount;
                    return total > 0 ? (
                      <Text style={styles.fieldHint}>
                        Total da fatura: {formatCurrency(total)}
                      </Text>
                    ) : null;
                  })()}
                  <FormField
                    label="Valor a pagar agora"
                    error={payValidation.fieldError(payFormErrors.amount)}
                  >
                    <CurrencyInput
                      valueCents={editAmountCents}
                      onChangeCents={setEditAmountCents}
                      error={payValidation.fieldError(payFormErrors.amount)}
                    />
                  </FormField>
                  <FormField
                    label="Conta de débito"
                    error={payValidation.fieldError(payFormErrors.account)}
                  >
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.chipRow}>
                        {accounts.map((a) => (
                          <Chip
                            key={a.id}
                            label={a.name}
                            selected={payAccountId === a.id}
                            onPress={() => setPayAccountId(a.id)}
                          />
                        ))}
                      </View>
                    </ScrollView>
                  </FormField>
                  <Button label="Pagar fatura" onPress={handlePay} loading={loading} />
                </>
              ) : (
                <>
                  <Text style={styles.fieldHint}>Pagamento registrado.</Text>
                  <Button
                    label="Desfazer pagamento"
                    variant="danger"
                    onPress={() => promptUndoPayment(payingPayable, () => setPaySheet(false))}
                  />
                </>
              )}
            </>
          )}

          {payingPayable?.sourceType === 'recurring_bill' && payingInstance?.status !== 'paid' ? (
            <DateField
              label="Vencimento"
              value={editDueDate}
              onChange={setEditDueDate}
              hint="Ajuste se caiu em fim de semana ou feriado"
              required
              touched={payValidation.attempted}
            />
          ) : payingInstance ? (
            <FormField label="Vencimento">
              <Text style={styles.readOnlyValue}>
                {formatFullDate(payingInstance.dueDate)}
              </Text>
            </FormField>
          ) : null}

          {payingPayable?.sourceType === 'recurring_bill' &&
            payingInstance &&
            (payingInstance.billType === 'variable' || payingInstance.billType === 'fixed') &&
            payingInstance.status !== 'paid' && (
            <FormField
              label="Valor desta conta"
              error={payValidation.fieldError(payFormErrors.amount)}
            >
              <CurrencyInput
                valueCents={editAmountCents}
                onChangeCents={setEditAmountCents}
                error={payValidation.fieldError(payFormErrors.amount)}
              />
            </FormField>
          )}

          {payingPayable?.sourceType === 'recurring_bill' && (
            <>
              {payingInstance?.status !== 'paid' ? (
                <>
                  <FormField label="Forma de pagamento">
                    <View style={styles.chipRow}>
                      <Chip
                        label="Conta bancária"
                        selected={paySource === 'bank_account'}
                        onPress={() => setPaySource('bank_account')}
                        icon="account-balance-wallet"
                      />
                      <Chip
                        label="Cartão de crédito"
                        selected={paySource === 'credit_card'}
                        onPress={() => setPaySource('credit_card')}
                        icon="credit-card"
                      />
                    </View>
                  </FormField>

                  {paySource === 'bank_account' ? (
                    <FormField
                      label="Conta"
                      error={payValidation.fieldError(payFormErrors.account)}
                    >
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.chipRow}>
                          {accounts.map((a) => (
                            <Chip
                              key={a.id}
                              label={a.name}
                              selected={payAccountId === a.id}
                              onPress={() => setPayAccountId(a.id)}
                            />
                          ))}
                        </View>
                      </ScrollView>
                    </FormField>
                  ) : (
                    <FormField
                      label="Cartão"
                      error={payValidation.fieldError(payFormErrors.creditCard)}
                    >
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.chipRow}>
                          {creditCards.map((c) => (
                            <Chip
                              key={c.id}
                              label={c.name}
                              selected={payCreditCardId === c.id}
                              onPress={() => setPayCreditCardId(c.id)}
                            />
                          ))}
                        </View>
                      </ScrollView>
                      {creditCards.length === 0 && (
                        <Text style={styles.fieldHint}>
                          Cadastre um cartão ativo na aba Cartões.
                        </Text>
                      )}
                      <Text style={styles.fieldHint}>
                        O valor entra na fatura do cartão. O saldo bancário só
                        muda quando a fatura for paga.
                      </Text>
                    </FormField>
                  )}
                </>
              ) : payingInstance?.paymentSettlementType ? (
                <Text style={styles.readOnlyValue}>
                  {formatBillPaymentLabel(
                    payingInstance.paymentSettlementType,
                    payingInstance.creditCardName
                  )}
                </Text>
              ) : null}

              <FormField label="Observações (opcional)">
                <FormInput value={editNotes} onChangeText={setEditNotes} />
              </FormField>

              {payingInstance?.status !== 'paid' ? (
                <>
                  <Button
                    label="Salvar alterações"
                    variant="ghost"
                    onPress={handleSaveInstance}
                    loading={loading}
                  />
                  <Button label="Marcar como paga" onPress={handlePay} loading={loading} />
                  {payingPayable && (
                    <Button
                      label="Excluir esta competência"
                      variant="danger"
                      onPress={() =>
                        promptDeleteInstance(payingPayable, () => setPaySheet(false))
                      }
                    />
                  )}
                </>
              ) : payingPayable ? (
                <>
                  <Text style={styles.fieldHint}>Pagamento registrado.</Text>
                  <Button
                    label="Desfazer pagamento"
                    variant="danger"
                    onPress={() =>
                      promptUndoPayment(payingPayable, () => setPaySheet(false))
                    }
                  />
                </>
              ) : null}
            </>
          )}
        </View>
      </AppBottomSheet>
    </SafeAreaView>
  );
}

function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: keyof typeof MaterialIcons.glyphMap;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {icon ? (
        <MaterialIcons
          name={icon}
          size={16}
          color={selected ? colors.background : colors.textMuted}
        />
      ) : null}
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  headerBlock: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  screenTitle: {
    color: c.text,
    fontSize: font.xxl,
    fontWeight: '700',
  },
  screenSubtitle: {
    color: c.textMuted,
    fontSize: font.sm,
  },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  sheetSubtitle: { color: c.textMuted, fontSize: font.sm, marginTop: -spacing.sm },
  field: { gap: spacing.xs },
  fieldLabel: { color: c.textMuted, fontSize: font.sm },
  fieldHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    marginTop: spacing.xs,
  },
  readOnlyValue: {
    color: c.text,
    fontSize: font.md,
    paddingVertical: spacing.sm,
  },
  input: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    color: c.text,
    fontSize: font.md,
    padding: spacing.md,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  chipSelected: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  chipLabel: { color: c.textMuted, fontSize: font.sm },
  chipLabelSelected: { color: c.primary, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: { color: c.text, fontSize: font.md },
  fixedAmount: {
    color: c.text,
    fontSize: font.xxl,
    fontWeight: '700',
  },
  emptyFab: { padding: spacing.md, paddingBottom: spacing.xl },
});
}

