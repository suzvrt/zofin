import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import Swipeable from 'react-native-gesture-handler/Swipeable';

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
import { FAB } from '@/components/FAB';
import { PayableRow } from '@/components/PayableRow';
import { tabScreenTitleBlock } from '@/constants/tab-screen-layout';
import { colors, font, radius, spacing } from '@/constants/theme';
import { useTabScreenLayout } from '@/hooks/useTabScreenLayout';
import { useFormValidation } from '@/hooks/useFormValidation';
import { usePressAnimation } from '@/hooks/usePressAnimation';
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
import { payPayableItem } from '@/services/payables';
import type { PaymentSettlementType } from '@/constants/payment-settlement';
import { formatBillPaymentLabel } from '@/constants/payment-settlement';
import { syncPayables } from '@/services/payable-sync';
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

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function animateListLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

const UPCOMING_PREVIEW_COUNT = 5;

type BillPaySource = 'bank_account' | 'credit_card';
const UPCOMING_ENTER_STAGGER_MS = 40;
const UPCOMING_ENTER_DURATION_MS = 220;

type ListItem =
  | { kind: 'section'; title: string; count: number }
  | { kind: 'payable'; payable: PayableItem; animateEnter?: boolean; enterIndex?: number }
  | { kind: 'upcoming-more' }
  | { kind: 'upcoming-less' }
  | { kind: 'templates-header' }
  | { kind: 'template'; template: RecurringBillTemplate };

const EMPTY_DASHBOARD: PayablesDashboard = {
  upcoming: [],
  overdue: [],
  recentlyPaid: [],
  pendingCount: 0,
};

export default function BillsScreen() {
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useTabScreenLayout();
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
    await syncPayables();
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

  useEffect(() => {
    if (dashboard.upcoming.length <= UPCOMING_PREVIEW_COUNT) {
      setUpcomingShowAll(false);
    }
  }, [dashboard.upcoming.length]);

  const billsItems: ListItem[] = [];
  if (dashboard.overdue.length > 0) {
    billsItems.push({ kind: 'section', title: 'Vencidas', count: dashboard.overdue.length });
    dashboard.overdue.forEach((p) => billsItems.push({ kind: 'payable', payable: p }));
  }
  if (dashboard.upcoming.length > 0) {
    const upcomingTotal = dashboard.upcoming.length;
    const hasMoreUpcoming = upcomingTotal > UPCOMING_PREVIEW_COUNT;
    const visibleUpcoming = upcomingShowAll
      ? dashboard.upcoming
      : dashboard.upcoming.slice(0, UPCOMING_PREVIEW_COUNT);

    billsItems.push({
      kind: 'section',
      title: 'Próximos pagamentos',
      count: upcomingTotal,
    });

    visibleUpcoming.forEach((p, index) => {
      const isBeyondPreview = upcomingShowAll && index >= UPCOMING_PREVIEW_COUNT;
      billsItems.push({
        kind: 'payable',
        payable: p,
        animateEnter: isBeyondPreview,
        enterIndex: isBeyondPreview ? index - UPCOMING_PREVIEW_COUNT : undefined,
      });
    });

    if (hasMoreUpcoming) {
      billsItems.push({ kind: upcomingShowAll ? 'upcoming-less' : 'upcoming-more' });
    }
  }
  if (dashboard.recentlyPaid.length > 0) {
    billsItems.push({
      kind: 'section',
      title: 'Pagas recentemente',
      count: dashboard.recentlyPaid.length,
    });
    dashboard.recentlyPaid.forEach((p) => billsItems.push({ kind: 'payable', payable: p }));
  }
  billsItems.push({ kind: 'templates-header' });
  templates.forEach((t) => billsItems.push({ kind: 'template', template: t }));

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
    if (
      payingInstance?.billType === 'variable' &&
      payingInstance.status !== 'paid'
    ) {
      if (editAmountCents <= 0) {
        errors.amount = 'Campo obrigatório';
      }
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

    if (instance.billType === 'variable') {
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

    const amount =
      payingInstance.billType === 'fixed'
        ? payingInstance.amount
        : centsToReais(editAmountCents);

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

  const isEmpty =
    dashboard.overdue.length === 0 &&
    dashboard.upcoming.length === 0 &&
    dashboard.recentlyPaid.length === 0 &&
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
          if (row.kind === 'section') return `section-${row.title}`;
          if (row.kind === 'payable') return row.payable.id;
          if (row.kind === 'upcoming-more') return 'upcoming-more';
          if (row.kind === 'upcoming-less') return 'upcoming-less';
          if (row.kind === 'template') return `tpl-${row.template.id}`;
          return 'templates-header';
        }}
        contentContainerStyle={tabLayout.contentContainerStyle}
        ListHeaderComponent={
          isSkeleton ? (
            <TabListSkeletonHeader variant="bills" />
          ) : (
            <View style={styles.headerBlock}>
              <Text style={styles.screenTitle}>Pagamentos</Text>
              <Text style={styles.screenSubtitle}>
                Contas recorrentes e faturas de cartão
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          if (isSkeleton) return <TabListSkeletonRow variant="list" />;
          const row = item as ListItem;
          if (row.kind === 'section') {
            return (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{row.title}</Text>
                <Text style={styles.sectionCount}>{row.count}</Text>
              </View>
            );
          }
          if (row.kind === 'upcoming-more' || row.kind === 'upcoming-less') {
            const showAll = row.kind === 'upcoming-more';
            const hiddenCount = dashboard.upcoming.length - UPCOMING_PREVIEW_COUNT;
            return (
              <UpcomingListToggle
                showAll={showAll}
                hiddenCount={hiddenCount}
                onPress={() => {
                  haptic.light();
                  animateListLayout();
                  setUpcomingShowAll(showAll);
                }}
              />
            );
          }
          if (row.kind === 'payable') {
            const payableRow = (
              <PayableSwipeRow
                payable={row.payable}
                onPay={() => openPay(row.payable)}
                onPress={() => openPay(row.payable)}
                onUndo={() => promptUndoPayment(row.payable)}
                onDelete={() => promptDeleteInstance(row.payable)}
              />
            );
            if (row.animateEnter) {
              const delay = (row.enterIndex ?? 0) * UPCOMING_ENTER_STAGGER_MS;
              return (
                <Animated.View
                  entering={FadeIn.duration(UPCOMING_ENTER_DURATION_MS).delay(delay)}
                >
                  {payableRow}
                </Animated.View>
              );
            }
            return payableRow;
          }
          if (row.kind === 'templates-header') {
            return <Text style={styles.templatesTitle}>Templates</Text>;
          }
          return (
            <TemplateRow
              template={row.template}
              onPress={() => openEditTemplate(row.template)}
              onDelete={() => handleDeleteTemplate(row.template)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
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
              <Text style={styles.fixedAmount}>{formatCurrency(payingPayable.amount)}</Text>
              <Text style={styles.readOnlyValue}>
                Vence {formatFullDate(payingPayable.dueDate)}
              </Text>
              {payingPayable.status !== 'paid' ? (
                <>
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

          {payingPayable?.sourceType === 'recurring_bill' && payingInstance?.billType === 'variable' && (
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

          {payingPayable?.sourceType === 'recurring_bill' && payingInstance?.billType === 'fixed' && (
            <Text style={styles.fixedAmount}>
              {formatCurrency(payingInstance.amount)}
            </Text>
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

function UpcomingListToggle({
  showAll,
  hiddenCount,
  onPress,
}: {
  showAll: boolean;
  hiddenCount: number;
  onPress: () => void;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel={
        showAll
          ? `Mostrar todos, mais ${hiddenCount} pagamentos`
          : 'Mostrar menos pagamentos'
      }
    >
      <Animated.View
        entering={FadeIn.duration(UPCOMING_ENTER_DURATION_MS)}
        style={[styles.upcomingToggle, animatedStyle]}
      >
        <Text style={styles.upcomingToggleText}>
          {showAll ? 'Mostrar todos' : 'Mostrar menos'}
        </Text>
        <MaterialIcons
          name={showAll ? 'expand-more' : 'expand-less'}
          size={20}
          color={colors.primary}
        />
      </Animated.View>
    </Pressable>
  );
}

function PayableSwipeRow({
  payable,
  onPay,
  onPress,
  onUndo,
  onDelete,
}: {
  payable: PayableItem;
  onPay: () => void;
  onPress: () => void;
  onUndo: () => void;
  onDelete: () => void;
}) {
  const isPaid = payable.status === 'paid';
  const canDeleteInstance =
    !isPaid && payable.sourceType === 'recurring_bill';

  return (
    <Swipeable
      renderRightActions={() =>
        isPaid ? (
          <Pressable style={styles.swipeUndo} onPress={onUndo}>
            <MaterialIcons name="undo" size={22} color="#fff" />
            <Text style={styles.swipeUndoText}>Desfazer</Text>
          </Pressable>
        ) : canDeleteInstance ? (
          <View style={styles.swipeActionsRow}>
            <Pressable style={styles.swipeDelete} onPress={onDelete}>
              <MaterialIcons name="delete-outline" size={22} color="#fff" />
              <Text style={styles.swipeDeleteText}>Excluir</Text>
            </Pressable>
            <Pressable style={styles.swipePay} onPress={onPay}>
              <MaterialIcons name="check" size={22} color="#000" />
              <Text style={styles.swipePayText}>Pagar</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.swipePay} onPress={onPay}>
            <MaterialIcons name="check" size={22} color="#000" />
            <Text style={styles.swipePayText}>Pagar</Text>
          </Pressable>
        )
      }
      overshootRight={false}
      onSwipeableOpen={() => haptic.light()}
    >
      <PayableRow item={payable} onPress={onPress} />
    </Swipeable>
  );
}

function TemplateRow({
  template,
  onPress,
  onDelete,
}: {
  template: RecurringBillTemplate;
  onPress: () => void;
  onDelete: () => void;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={animatedStyle}>
        <SurfaceCard style={styles.templateRow}>
          <View style={styles.templateInfo}>
            <Text style={[styles.billName, !template.active && styles.inactive]}>
              {template.name}
            </Text>
            <Text style={styles.billMeta}>
              {template.billType === 'fixed' ? 'Fixa' : 'Variável'} · dia{' '}
              {template.dueDay}
              {template.remindersEnabled
                ? ` · lembrete ${template.reminderDaysBefore}d`
                : ''}
            </Text>
          </View>
          <Pressable onPress={onDelete} hitSlop={12}>
            <MaterialIcons name="delete-outline" size={20} color={colors.textSubtle} />
          </Pressable>
        </SurfaceCard>
      </Animated.View>
    </Pressable>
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  headerBlock: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  screenTitle: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
  },
  screenSubtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sectionCount: {
    color: colors.textSubtle,
    fontSize: font.sm,
  },
  upcomingToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  upcomingToggleText: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  templatesTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  billInfo: { flex: 1, gap: 2 },
  billName: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  billMeta: { color: colors.textMuted, fontSize: font.sm },
  billAmount: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  templateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  templateInfo: { flex: 1, gap: 2 },
  inactive: { opacity: 0.5 },
  swipeActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
  swipePay: {
    backgroundColor: colors.income,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: radius.lg,
    gap: 4,
  },
  swipePayText: { color: '#000', fontSize: font.sm, fontWeight: '600' },
  swipeDelete: {
    backgroundColor: colors.expense,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: radius.lg,
    gap: 4,
  },
  swipeDeleteText: { color: '#fff', fontSize: font.sm, fontWeight: '600' },
  swipeUndo: {
    backgroundColor: colors.expense,
    justifyContent: 'center',
    alignItems: 'center',
    width: 88,
    borderRadius: radius.lg,
    marginLeft: spacing.sm,
    gap: 4,
  },
  swipeUndoText: { color: '#fff', fontSize: font.sm, fontWeight: '600' },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  sheetSubtitle: { color: colors.textMuted, fontSize: font.sm, marginTop: -spacing.sm },
  field: { gap: spacing.xs },
  fieldLabel: { color: colors.textMuted, fontSize: font.sm },
  fieldHint: {
    color: colors.textSubtle,
    fontSize: font.sm,
    marginTop: spacing.xs,
  },
  readOnlyValue: {
    color: colors.text,
    fontSize: font.md,
    paddingVertical: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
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
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  chipLabel: { color: colors.textMuted, fontSize: font.sm },
  chipLabelSelected: { color: colors.primary, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: { color: colors.text, fontSize: font.md },
  fixedAmount: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
  },
  emptyFab: { padding: spacing.md, paddingBottom: spacing.xl },
});
