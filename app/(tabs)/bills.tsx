import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import Swipeable from 'react-native-gesture-handler/Swipeable';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { PayableRow } from '@/components/PayableRow';
import { colors, font, radius, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { useDeletePayableInstance } from '@/hooks/useDeletePayableInstance';
import { useUndoPayablePayment } from '@/hooks/useUndoPayablePayment';
import { haptic } from '@/utils/haptics';
import { getAccounts } from '@/services/accounts';
import {
  getRecurringBillInstance,
  payRecurringBillInstance,
  updateInstanceAmount,
  updateInstanceDueDate,
  updateInstanceNotes,
} from '@/services/recurring-bill-instances';
import {
  createRecurringBillTemplate,
  deleteRecurringBillTemplate,
  getRecurringBillTemplates,
  updateRecurringBillTemplate,
} from '@/services/recurring-bill-templates';
import { getPayablesDashboard, payPayableItem } from '@/services/payables';
import { syncPayables } from '@/services/payable-sync';
import { Account, PayableItem, PayablesDashboard } from '@/types';
import type {
  RecurrenceType,
  RecurringBillInstance,
  RecurringBillInstanceStatus,
  RecurringBillTemplate,
  RecurringBillType,
} from '@/types/recurring-bills';
import { formatBillCompetenceLabel } from '@/utils/recurrence-helpers';
import { formatCurrency, formatFullDate, isoToDateBr } from '@/utils/format';
import { parseAmount, parseDateBr, parseDay } from '@/utils/parse';

type ListItem =
  | { kind: 'section'; title: string; count: number }
  | { kind: 'payable'; payable: PayableItem }
  | { kind: 'templates-header' }
  | { kind: 'template'; template: RecurringBillTemplate };

export default function BillsScreen() {
  const [dashboard, setDashboard] = useState<PayablesDashboard>({
    upcoming: [],
    overdue: [],
    recentlyPaid: [],
    pendingCount: 0,
  });
  const [templates, setTemplates] = useState<RecurringBillTemplate[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const [templateSheet, setTemplateSheet] = useState(false);
  const [paySheet, setPaySheet] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<RecurringBillTemplate | null>(null);
  const [payingInstance, setPayingInstance] = useState<RecurringBillInstance | null>(null);
  const [payingPayable, setPayingPayable] = useState<PayableItem | null>(null);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [billType, setBillType] = useState<RecurringBillType>('fixed');
  const [defaultAmount, setDefaultAmount] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('monthly');
  const [dueDay, setDueDay] = useState('10');
  const [accountId, setAccountId] = useState<number | null>(null);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderDays, setReminderDays] = useState('1');
  const [active, setActive] = useState(true);
  const [defaultCategoryId, setDefaultCategoryId] = useState<number | null>(null);

  const [payAccountId, setPayAccountId] = useState<number | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const applyDashboard = useCallback(() => {
    setDashboard(getPayablesDashboard());
    setTemplates(getRecurringBillTemplates());
  }, []);

  const load = useCallback(() => {
    applyDashboard();
    void syncPayables().then(applyDashboard);
    const accs = getAccounts();
    setAccounts(accs);
    if (accs.length > 0 && payAccountId === null) setPayAccountId(accs[0].id);
  }, [applyDashboard, payAccountId]);

  useFocusEffect(load);

  const refreshPayables = useCallback(() => {
    setPaySheet(false);
    setPayingPayable(null);
    setPayingInstance(null);
    applyDashboard();
    void syncPayables().then(applyDashboard);
  }, [applyDashboard]);

  const { promptUndoPayment } = useUndoPayablePayment(refreshPayables);
  const { promptDeleteInstance } = useDeletePayableInstance(refreshPayables);

  const listData: ListItem[] = [];
  if (dashboard.overdue.length > 0) {
    listData.push({ kind: 'section', title: 'Vencidas', count: dashboard.overdue.length });
    dashboard.overdue.forEach((p) => listData.push({ kind: 'payable', payable: p }));
  }
  if (dashboard.upcoming.length > 0) {
    listData.push({ kind: 'section', title: 'Próximos pagamentos', count: dashboard.upcoming.length });
    dashboard.upcoming.forEach((p) => listData.push({ kind: 'payable', payable: p }));
  }
  if (dashboard.recentlyPaid.length > 0) {
    listData.push({
      kind: 'section',
      title: 'Pagas recentemente',
      count: dashboard.recentlyPaid.length,
    });
    dashboard.recentlyPaid.forEach((p) => listData.push({ kind: 'payable', payable: p }));
  }
  listData.push({ kind: 'templates-header' });
  templates.forEach((t) => listData.push({ kind: 'template', template: t }));

  function resetTemplateForm() {
    setName('');
    setDescription('');
    setBillType('fixed');
    setDefaultAmount('');
    setRecurrence('monthly');
    setDueDay('10');
    setRemindersEnabled(true);
    setReminderDays('1');
    setActive(true);
    setDefaultCategoryId(null);
    if (accounts.length > 0) setAccountId(accounts[0].id);
  }

  function openCreateTemplate() {
    setEditingTemplate(null);
    resetTemplateForm();
    setTemplateSheet(true);
  }

  function openEditTemplate(t: RecurringBillTemplate) {
    setEditingTemplate(t);
    setName(t.name);
    setDescription(t.description ?? '');
    setBillType(t.billType);
    setDefaultAmount(t.defaultAmount != null ? String(t.defaultAmount) : '');
    setRecurrence(t.recurrence);
    setDueDay(String(t.dueDay));
    setAccountId(t.accountId);
    setRemindersEnabled(t.remindersEnabled);
    setReminderDays(String(t.reminderDaysBefore));
    setActive(t.active);
    setDefaultCategoryId(t.defaultCategoryId);
    setTemplateSheet(true);
  }

  function openPay(payable: PayableItem) {
    setPayingPayable(payable);

    if (payable.sourceType === 'credit_card_invoice') {
      setPayAccountId(payable.accountId ?? accounts[0]?.id ?? null);
      setPaySheet(true);
      return;
    }

    const instance = getRecurringBillInstance(payable.sourceId);
    if (!instance) return;

    setPayingInstance(instance);
    setEditAmount(instance.amount > 0 ? String(instance.amount) : '');
    setEditDueDate(isoToDateBr(instance.dueDate));
    setEditNotes(instance.notes ?? '');
    const tpl = templates.find((t) => t.id === instance.templateId);
    setPayAccountId(
      instance.accountId ?? tpl?.accountId ?? (accounts[0]?.id ?? null)
    );
    setPaySheet(true);
  }

  async function applyInstanceEdits(instance: RecurringBillInstance): Promise<void> {
    const parsedDue = parseDateBr(editDueDate);
    if (!parsedDue) {
      throw new Error('Data de vencimento inválida. Use DD/MM/AAAA.');
    }

    const newDue = new Date(parsedDue);
    newDue.setHours(0, 0, 0, 0);
    const oldDue = new Date(instance.dueDate);
    oldDue.setHours(0, 0, 0, 0);
    if (newDue.getTime() !== oldDue.getTime()) {
      await updateInstanceDueDate(instance.id, parsedDue);
    }

    if (instance.billType === 'variable') {
      const amount = parseAmount(editAmount);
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
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  function handleSaveTemplate() {
    if (!name.trim()) return;
    const day = parseDay(dueDay);
    if (day == null) return;

    const input = {
      name: name.trim(),
      description: description.trim() || null,
      billType,
      defaultAmount:
        defaultAmount.trim() !== '' ? parseAmount(defaultAmount) : null,
      recurrence,
      dueDay: day,
      accountId,
      defaultCategoryId,
      remindersEnabled,
      reminderDaysBefore: parseInt(reminderDays, 10) || 1,
      active,
    };

    if (billType === 'fixed' && input.defaultAmount == null) return;

    setLoading(true);
    try {
      if (editingTemplate) {
        updateRecurringBillTemplate(editingTemplate.id, input);
      } else {
        createRecurringBillTemplate(input);
      }
      Keyboard.dismiss();
      setTemplateSheet(false);
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePay() {
    if (!payAccountId) {
      Alert.alert('Conta', 'Selecione a conta de pagamento.');
      return;
    }

    if (payingPayable?.sourceType === 'credit_card_invoice') {
      setLoading(true);
      try {
        payPayableItem('credit_card_invoice', payingPayable.sourceId, payAccountId);
        haptic.medium();
        Keyboard.dismiss();
        setPaySheet(false);
        setPayingPayable(null);
        load();
      } catch (e) {
        Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível pagar.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!payingInstance) return;

    const amount =
      payingInstance.billType === 'fixed'
        ? payingInstance.amount
        : parseAmount(editAmount);
    if (amount == null || amount <= 0) {
      Alert.alert('Valor', 'Informe um valor válido para pagar.');
      return;
    }

    setLoading(true);
    try {
      await applyInstanceEdits(payingInstance);
      payRecurringBillInstance(payingInstance.id, payAccountId);
      haptic.medium();
      Keyboard.dismiss();
      setPaySheet(false);
      setPayingPayable(null);
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível pagar.');
    } finally {
      setLoading(false);
    }
  }

  function handleDeleteTemplate(t: RecurringBillTemplate) {
    Alert.alert('Excluir', `Remover "${t.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          try {
            deleteRecurringBillTemplate(t.id);
            load();
          } catch (e) {
            Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível excluir.');
          }
        },
      },
    ]);
  }

  const isEmpty =
    dashboard.overdue.length === 0 &&
    dashboard.upcoming.length === 0 &&
    dashboard.recentlyPaid.length === 0 &&
    templates.length === 0;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={listData}
        keyExtractor={(item, index) => {
          if (item.kind === 'section') return `section-${item.title}`;
          if (item.kind === 'payable') return item.payable.id;
          if (item.kind === 'template') return `tpl-${item.template.id}`;
          return 'templates-header';
        }}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={styles.screenTitle}>Pagamentos</Text>
            <Text style={styles.screenSubtitle}>
              Contas recorrentes e faturas de cartão
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          if (item.kind === 'section') {
            return (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{item.title}</Text>
                <Text style={styles.sectionCount}>{item.count}</Text>
              </View>
            );
          }
          if (item.kind === 'payable') {
            return (
              <PayableSwipeRow
                payable={item.payable}
                onPay={() => openPay(item.payable)}
                onPress={() => openPay(item.payable)}
                onUndo={() => promptUndoPayment(item.payable)}
                onDelete={() => promptDeleteInstance(item.payable)}
              />
            );
          }
          if (item.kind === 'templates-header') {
            return <Text style={styles.templatesTitle}>Templates</Text>;
          }
          return (
            <TemplateRow
              template={item.template}
              onPress={() => openEditTemplate(item.template)}
              onDelete={() => handleDeleteTemplate(item.template)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="payments"
            message="Nenhum pagamento pendente"
            subtitle='Toque em "+" para criar contas recorrentes'
          />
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

            <Field label="Nome">
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ex: Internet, Aluguel"
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

            <Field label="Descrição (opcional)">
              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

            <Field label="Tipo">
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
            </Field>

            <Field
              label={
                billType === 'fixed' ? 'Valor padrão' : 'Valor estimado (opcional)'
              }
            >
              <TextInput
                style={styles.input}
                value={defaultAmount}
                onChangeText={setDefaultAmount}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

            <Field label="Recorrência">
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
            </Field>

            <Field label="Dia de vencimento">
              <TextInput
                style={styles.input}
                value={dueDay}
                onChangeText={setDueDay}
                keyboardType="number-pad"
                maxLength={2}
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

            <Field label="Conta de pagamento (opcional)">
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
            </Field>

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
              <Field label="Dias de antecedência">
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
              </Field>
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
                  <Field label="Conta de débito">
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
                  </Field>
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
            <Field label="Vencimento">
              <TextInput
                style={styles.input}
                value={editDueDate}
                onChangeText={setEditDueDate}
                placeholder="DD/MM/AAAA"
                placeholderTextColor={colors.textSubtle}
                keyboardType="number-pad"
              />
              <Text style={styles.fieldHint}>
                Ajuste se caiu em fim de semana ou feriado
              </Text>
            </Field>
          ) : payingInstance ? (
            <Field label="Vencimento">
              <Text style={styles.readOnlyValue}>
                {formatFullDate(payingInstance.dueDate)}
              </Text>
            </Field>
          ) : null}

          {payingPayable?.sourceType === 'recurring_bill' && payingInstance?.billType === 'variable' && (
            <Field label="Valor desta conta">
              <TextInput
                style={styles.input}
                value={editAmount}
                onChangeText={setEditAmount}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={colors.textSubtle}
              />
            </Field>
          )}

          {payingPayable?.sourceType === 'recurring_bill' && payingInstance?.billType === 'fixed' && (
            <Text style={styles.fixedAmount}>
              {formatCurrency(payingInstance.amount)}
            </Text>
          )}

          {payingPayable?.sourceType === 'recurring_bill' && (
            <>
              <Field label="Conta">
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
              </Field>

              <Field label="Observações (opcional)">
                <TextInput
                  style={styles.input}
                  value={editNotes}
                  onChangeText={setEditNotes}
                  placeholderTextColor={colors.textSubtle}
                />
              </Field>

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
        <Card style={styles.templateRow}>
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
        </Card>
      </Animated.View>
    </Pressable>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 100 },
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
