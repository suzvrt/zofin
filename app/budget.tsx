import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CategoryPicker } from '@/components/CategoryPicker';
import { EmptyState } from '@/components/EmptyState';
import { FinancialThermometer } from '@/components/FinancialThermometer';
import { GoalProgressBar } from '@/components/GoalProgressBar';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getRecurringFixedExpensesEstimate } from '@/services/budgeting-helpers';
import {
  deactivateMonthlyBudgetPlan,
  getDynamicBudgetSnapshot,
  getMonthlyBudgetPlan,
  saveMonthlyBudgetPlan,
} from '@/services/budgeting-services';
import { getGoalProgressList } from '@/services/analytics-helpers';
import {
  createSpendingGoal,
  deleteSpendingGoal,
  getSpendingGoals,
  updateSpendingGoal,
} from '@/services/budgeting-services';
import { getCategories } from '@/services/category-services';
import type {
  BudgetPlanMode,
  DynamicBudgetSnapshot,
  GoalProgress,
  MonthlyBudgetPlan,
  SpendingGoal,
} from '@/types';
import { parseAmount } from '@/utils/parse';
import { formatCurrency } from '@/utils/format';

export default function BudgetScreen() {
  const router = useRouter();
  const [goals, setGoals] = useState<SpendingGoal[]>([]);
  const [progress, setProgress] = useState<GoalProgress[]>([]);
  const [snapshot, setSnapshot] = useState<DynamicBudgetSnapshot | null>(null);
  const [plan, setPlan] = useState<MonthlyBudgetPlan | null>(null);

  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const [editing, setEditing] = useState<SpendingGoal | null>(null);
  const [limit, setLimit] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [isGlobal, setIsGlobal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [planMode, setPlanMode] = useState<BudgetPlanMode>('savings_goal');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [fixedExpenses, setFixedExpenses] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [useActualIncome, setUseActualIncome] = useState(false);

  const load = useCallback(() => {
    setGoals(getSpendingGoals(true));
    setProgress(getGoalProgressList());
    setSnapshot(getDynamicBudgetSnapshot());
    setPlan(getMonthlyBudgetPlan());
  }, []);

  useFocusEffect(load);

  const projectedVariable = useMemo(() => {
    const income = parseAmount(monthlyIncome) ?? 0;
    const fixed = parseAmount(fixedExpenses) ?? 0;
    const target = parseAmount(targetAmount) ?? 0;
    if (planMode === 'variable_cap') return target;
    return Math.max(0, income - fixed - target);
  }, [planMode, monthlyIncome, fixedExpenses, targetAmount]);

  function openCreate() {
    setEditing(null);
    setLimit('');
    setCategoryId(null);
    setIsGlobal(false);
    setGoalSheetOpen(true);
  }

  function openEdit(goal: SpendingGoal) {
    setEditing(goal);
    setLimit(String(goal.monthlyLimit));
    setIsGlobal(goal.categoryId == null);
    setCategoryId(goal.categoryId);
    setGoalSheetOpen(true);
  }

  function openPlanSheet() {
    const existing = getMonthlyBudgetPlan();
    if (existing) {
      setPlanMode(existing.mode);
      setMonthlyIncome(String(existing.monthlyIncome));
      setFixedExpenses(String(existing.fixedExpenses));
      setTargetAmount(String(existing.targetAmount));
      setUseActualIncome(existing.useActualIncome);
    } else {
      setPlanMode('savings_goal');
      setMonthlyIncome('');
      setFixedExpenses('');
      setTargetAmount('');
      setUseActualIncome(false);
    }
    setPlanSheetOpen(true);
  }

  function applyFixedSuggestion() {
    const estimate = getRecurringFixedExpensesEstimate();
    if (estimate > 0) {
      setFixedExpenses(String(estimate));
    } else {
      Alert.alert(
        'Sem contas fixas',
        'Cadastre contas recorrentes do tipo fixo para obter uma sugestão.'
      );
    }
  }

  function handleSaveGoal() {
    const parsed = parseAmount(limit);
    if (parsed == null || parsed <= 0) return;

    setLoading(true);
    try {
      const input = {
        categoryId: isGlobal ? null : categoryId,
        monthlyLimit: parsed,
        active: true,
      };
      if (editing) {
        updateSpendingGoal(editing.id, input);
      } else {
        createSpendingGoal(input);
      }
      Keyboard.dismiss();
      setGoalSheetOpen(false);
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  function handleSavePlan() {
    const income = parseAmount(monthlyIncome) ?? 0;
    const fixed = parseAmount(fixedExpenses) ?? 0;
    const target = parseAmount(targetAmount);
    if (target == null || target < 0) {
      Alert.alert('Erro', 'Informe um valor válido para a meta.');
      return;
    }
    if (planMode === 'variable_cap' && target <= 0) {
      Alert.alert('Erro', 'Informe o teto de consumo variável.');
      return;
    }

    setLoading(true);
    try {
      saveMonthlyBudgetPlan({
        mode: planMode,
        monthlyIncome: income,
        fixedExpenses: fixed,
        targetAmount: target,
        useActualIncome,
        active: true,
      });
      Keyboard.dismiss();
      setPlanSheetOpen(false);
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  function handleDeactivatePlan() {
    Alert.alert(
      'Desativar ritmo',
      'O termômetro deixará de aparecer no início. Metas por categoria continuam ativas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: () => {
            deactivateMonthlyBudgetPlan();
            load();
          },
        },
      ]
    );
  }

  function handleDelete(goal: SpendingGoal) {
    Alert.alert('Excluir meta', 'Deseja remover esta meta de gastos?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteSpendingGoal(goal.id);
          load();
        },
      },
    ]);
  }

  const categories = getCategories();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Orçamento</Text>
        <Pressable onPress={openCreate} hitSlop={12}>
          <MaterialIcons name="add" size={26} color={colors.primary} />
        </Pressable>
      </View>

      <FlatList
        data={goals}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Card style={styles.planCard}>
              <View style={styles.planHeader}>
                <Text style={styles.sectionLabel}>Ritmo do mês</Text>
                <Pressable onPress={openPlanSheet} hitSlop={8}>
                  <Text style={styles.planAction}>
                    {plan?.active ? 'Editar' : 'Configurar'}
                  </Text>
                </Pressable>
              </View>

              {snapshot ? (
                <FinancialThermometer snapshot={snapshot} />
              ) : (
                <Text style={styles.planEmpty}>
                  Defina receita, despesas fixas e meta para calcular quanto pode
                  gastar por dia sem comprometer o mês.
                </Text>
              )}

              {plan?.active && (
                <Pressable onPress={handleDeactivatePlan} style={styles.deactivateBtn}>
                  <Text style={styles.deactivateText}>Desativar ritmo</Text>
                </Pressable>
              )}
            </Card>

            {progress.length > 0 && (
              <Card style={styles.progressCard}>
                <Text style={styles.sectionLabel}>Metas por categoria</Text>
                {progress.map((p) => (
                  <GoalProgressBar key={p.goal.id} progress={p} />
                ))}
              </Card>
            )}
          </>
        }
        renderItem={({ item }) => (
          <Card style={styles.goalRow}>
            <Pressable style={styles.goalMain} onPress={() => openEdit(item)}>
              <Text style={styles.goalName}>
                {item.categoryId == null
                  ? 'Meta global'
                  : item.categoryName ?? 'Categoria'}
              </Text>
              <Text style={styles.goalLimit}>{formatCurrency(item.monthlyLimit)}/mês</Text>
            </Pressable>
            <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
              <MaterialIcons name="delete-outline" size={22} color={colors.textSubtle} />
            </Pressable>
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          goals.length === 0 ? (
            <EmptyState
              icon="flag"
              message="Nenhuma meta por categoria"
              subtitle="Opcional: limites mensais por categoria ou teto global."
            />
          ) : null
        }
        ListFooterComponent={
          <View style={styles.hintBlock}>
            <Text style={styles.hint}>
              O ritmo considera apenas gastos variáveis (despesas em conta e compras no
              cartão). Pagamentos de fatura, transferências e investimentos não entram.
            </Text>
          </View>
        }
      />

      <AppBottomSheet visible={planSheetOpen} onClose={() => setPlanSheetOpen(false)}>
        <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Planejamento do mês</Text>
            <Text style={styles.sheetSubtitle}>
              Calcula quanto você pode gastar por dia com base no que já gastou.
            </Text>

            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => setPlanMode('savings_goal')}
                style={[
                  styles.toggleBtn,
                  planMode === 'savings_goal' && styles.toggleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.toggleLabel,
                    planMode === 'savings_goal' && styles.toggleLabelActive,
                  ]}
                >
                  Economizar
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPlanMode('variable_cap')}
                style={[
                  styles.toggleBtn,
                  planMode === 'variable_cap' && styles.toggleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.toggleLabel,
                    planMode === 'variable_cap' && styles.toggleLabelActive,
                  ]}
                >
                  Teto de gastos
                </Text>
              </Pressable>
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.fieldLabel}>Usar receitas reais do mês</Text>
              <Switch
                value={useActualIncome}
                onValueChange={setUseActualIncome}
                trackColor={{ false: colors.border, true: colors.primaryMuted }}
                thumbColor={useActualIncome ? colors.primary : colors.textSubtle}
              />
            </View>

            {!useActualIncome && (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Receita mensal estimada (R$)</Text>
                <TextInput
                  style={styles.input}
                  value={monthlyIncome}
                  onChangeText={setMonthlyIncome}
                  keyboardType="decimal-pad"
                  placeholder="0,00"
                  placeholderTextColor={colors.textSubtle}
                />
              </View>
            )}

            <View style={styles.field}>
              <View style={styles.fieldHeader}>
                <Text style={styles.fieldLabel}>Despesas fixas do mês (R$)</Text>
                <Pressable onPress={applyFixedSuggestion} hitSlop={8}>
                  <Text style={styles.suggestLink}>Sugerir</Text>
                </Pressable>
              </View>
              <Text style={styles.fieldHint}>
                Aluguel, internet, financiamentos — não entram no ritmo diário.
              </Text>
              <TextInput
                style={styles.input}
                value={fixedExpenses}
                onChangeText={setFixedExpenses}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={colors.textSubtle}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>
                {planMode === 'savings_goal'
                  ? 'Quero economizar por mês (R$)'
                  : 'Gasto máximo variável por mês (R$)'}
              </Text>
              <TextInput
                style={styles.input}
                value={targetAmount}
                onChangeText={setTargetAmount}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={colors.textSubtle}
              />
            </View>

            {(parseAmount(targetAmount) ?? 0) > 0 && (
              <View style={styles.previewBox}>
                <Text style={styles.previewLabel}>Orçamento variável estimado</Text>
                <Text style={styles.previewValue}>
                  {formatCurrency(projectedVariable)}/mês
                </Text>
              </View>
            )}

            <View style={styles.actions}>
              <Button
                label="Cancelar"
                variant="ghost"
                onPress={() => setPlanSheetOpen(false)}
                style={styles.flex1}
              />
              <Button
                label="Salvar"
                onPress={handleSavePlan}
                loading={loading}
                disabled={parseAmount(targetAmount) == null}
                style={styles.flex1}
              />
            </View>
        </View>
      </AppBottomSheet>

      <AppBottomSheet visible={goalSheetOpen} onClose={() => setGoalSheetOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>
            {editing ? 'Editar meta' : 'Nova meta'}
          </Text>

          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setIsGlobal(false)}
              style={[styles.toggleBtn, !isGlobal && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleLabel, !isGlobal && styles.toggleLabelActive]}>
                Por categoria
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setIsGlobal(true);
                setCategoryId(null);
              }}
              style={[styles.toggleBtn, isGlobal && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleLabel, isGlobal && styles.toggleLabelActive]}>
                Global
              </Text>
            </Pressable>
          </View>

          {!isGlobal && (
            <CategoryPicker
              value={categoryId}
              onChange={setCategoryId}
              label="Categoria"
              allowNone={false}
            />
          )}

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Limite mensal (R$)</Text>
            <TextInput
              style={styles.input}
              value={limit}
              onChangeText={setLimit}
              keyboardType="decimal-pad"
              placeholder="0,00"
              placeholderTextColor={colors.textSubtle}
            />
          </View>

          <View style={styles.actions}>
            <Button
              label="Cancelar"
              variant="ghost"
              onPress={() => setGoalSheetOpen(false)}
              style={styles.flex1}
            />
            <Button
              label="Salvar"
              onPress={handleSaveGoal}
              loading={loading}
              disabled={parseAmount(limit) == null || (!isGlobal && categoryId == null)}
              style={styles.flex1}
            />
          </View>
        </View>
      </AppBottomSheet>
    </SafeAreaView>
  );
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
  title: {
    flex: 1,
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  planCard: { padding: spacing.md, gap: spacing.md, marginBottom: spacing.md },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planAction: { color: colors.primary, fontSize: font.sm, fontWeight: '600' },
  planEmpty: { color: colors.textMuted, fontSize: font.md, lineHeight: 22 },
  deactivateBtn: { alignSelf: 'flex-start', marginTop: spacing.xs },
  deactivateText: { color: colors.textSubtle, fontSize: font.sm },
  progressCard: { padding: spacing.md, gap: spacing.md, marginBottom: spacing.md },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  goalMain: { flex: 1, gap: 2 },
  goalName: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  goalLimit: { color: colors.textMuted, fontSize: font.sm },
  hintBlock: { marginTop: spacing.lg },
  hint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  sheet: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  sheetSubtitle: { color: colors.textMuted, fontSize: font.md, lineHeight: 20 },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  toggleBtnActive: { backgroundColor: colors.primaryMuted },
  toggleLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  toggleLabelActive: { color: colors.primary },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  field: { gap: spacing.xs },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  fieldHint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  suggestLink: { color: colors.primary, fontSize: font.sm, fontWeight: '600' },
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
  previewBox: {
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  previewLabel: { color: colors.textMuted, fontSize: font.sm },
  previewValue: { color: colors.primary, fontSize: font.lg, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
});
