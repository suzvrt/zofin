import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { CategoryPicker } from '@/components/CategoryPicker';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { EmptyState } from '@/components/EmptyState';
import { FinancialThermometer } from '@/components/FinancialThermometer';
import { GoalProgressBar } from '@/components/GoalProgressBar';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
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
import type {
  BudgetPlanMode,
  DynamicBudgetSnapshot,
  GoalProgress,
  MonthlyBudgetPlan,
  SpendingGoal,
} from '@/types';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { formatCurrency } from '@/utils/format';

export default function BudgetScreen() {
  const formStyles = useFormStyles();

  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { confirm, alert } = useConfirmDialog();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const [goals, setGoals] = useState<SpendingGoal[]>([]);
  const [progress, setProgress] = useState<GoalProgress[]>([]);
  const [snapshot, setSnapshot] = useState<DynamicBudgetSnapshot | null>(null);
  const [plan, setPlan] = useState<MonthlyBudgetPlan | null>(null);

  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const [editing, setEditing] = useState<SpendingGoal | null>(null);
  const [limitCents, setLimitCents] = useState(0);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [isGlobal, setIsGlobal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [planMode, setPlanMode] = useState<BudgetPlanMode>('savings_goal');
  const [monthlyIncomeCents, setMonthlyIncomeCents] = useState(0);
  const [fixedExpensesCents, setFixedExpensesCents] = useState(0);
  const [targetAmountCents, setTargetAmountCents] = useState(0);
  const [useActualIncome, setUseActualIncome] = useState(false);
  const goalValidation = useFormValidation();
  const planValidation = useFormValidation();

  const load = useCallback(() => {
    setGoals(getSpendingGoals(true));
    setProgress(getGoalProgressList());
    setSnapshot(getDynamicBudgetSnapshot());
    setPlan(getMonthlyBudgetPlan());
  }, []);

  useFocusEffect(load);

  const projectedVariable = useMemo(() => {
    const income = centsToReais(monthlyIncomeCents);
    const fixed = centsToReais(fixedExpensesCents);
    const target = centsToReais(targetAmountCents);
    if (planMode === 'variable_cap') return target;
    return Math.max(0, income - fixed - target);
  }, [planMode, monthlyIncomeCents, fixedExpensesCents, targetAmountCents]);

  function openCreate() {
    setEditing(null);
    setLimitCents(0);
    setCategoryId(null);
    setIsGlobal(false);
    goalValidation.resetAttempted();
    setGoalSheetOpen(true);
  }

  function openEdit(goal: SpendingGoal) {
    setEditing(goal);
    setLimitCents(reaisToCents(goal.monthlyLimit));
    setIsGlobal(goal.categoryId == null);
    setCategoryId(goal.categoryId);
    goalValidation.resetAttempted();
    setGoalSheetOpen(true);
  }

  const goalFormErrors = useMemo(() => {
    const errors: { limit?: string; category?: string } = {};
    if (limitCents <= 0) {
      errors.limit = 'Campo obrigatório';
    }
    if (!isGlobal && categoryId == null) {
      errors.category = 'Selecione uma categoria';
    }
    return errors;
  }, [limitCents, isGlobal, categoryId]);

  const hasGoalFormErrors = Object.keys(goalFormErrors).length > 0;

  function openPlanSheet() {
    const existing = getMonthlyBudgetPlan();
    if (existing) {
      setPlanMode(existing.mode);
      setMonthlyIncomeCents(reaisToCents(existing.monthlyIncome));
      setFixedExpensesCents(reaisToCents(existing.fixedExpenses));
      setTargetAmountCents(reaisToCents(existing.targetAmount));
      setUseActualIncome(existing.useActualIncome);
    } else {
      setPlanMode('savings_goal');
      setMonthlyIncomeCents(0);
      setFixedExpensesCents(0);
      setTargetAmountCents(0);
      setUseActualIncome(false);
    }
    planValidation.resetAttempted();
    setPlanSheetOpen(true);
  }

  const planFormErrors = useMemo(() => {
    const errors: { targetAmount?: string } = {};
    const target = centsToReais(targetAmountCents);
    if (planMode === 'variable_cap' && targetAmountCents <= 0) {
      errors.targetAmount = 'Informe um valor válido';
    }
    return errors;
  }, [targetAmountCents, planMode]);

  const hasPlanFormErrors = Object.keys(planFormErrors).length > 0;

  function applyFixedSuggestion() {
    const estimate = getRecurringFixedExpensesEstimate();
    if (estimate > 0) {
      setFixedExpensesCents(reaisToCents(estimate));
    } else {
      alert({
        title: 'Sem contas fixas',
        message:
          'Cadastre contas recorrentes do tipo fixo para obter uma sugestão.',
        variant: 'info',
      });
    }
  }

  function handleSaveGoal() {
    goalValidation.markAttempted();
    if (hasGoalFormErrors) return;

    const parsed = centsToReais(limitCents);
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
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  function handleSavePlan() {
    planValidation.markAttempted();
    if (hasPlanFormErrors) return;

    const income = centsToReais(monthlyIncomeCents);
    const fixed = centsToReais(fixedExpensesCents);
    const target = centsToReais(targetAmountCents);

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
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  function handleDeactivatePlan() {
    confirm({
      title: 'Desativar ritmo',
      message:
        'O termômetro deixará de aparecer no início. Metas por categoria continuam ativas.',
      confirmLabel: 'Desativar',
      destructive: true,
      onConfirm: () => {
        deactivateMonthlyBudgetPlan();
        load();
      },
    });
  }

  function handleDelete(goal: SpendingGoal) {
    confirm({
      title: 'Excluir limite',
      message: 'Deseja remover este limite de gasto?',
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        deleteSpendingGoal(goal.id);
        load();
      },
    });
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Poupança e limites',
          headerRight: () => (
            <StackHeaderButton
              edge="trailing"
              icon="add"
              iconSize={26}
              onPress={openCreate}
            />
          ),
        }}
      />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <FlatList
          style={listStyle}
          data={goals}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <>
              <SurfaceCard variant="elevated" style={styles.planCard}>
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
              </SurfaceCard>

              {progress.length > 0 && (
                <SurfaceCard style={styles.progressCard}>
                <Text style={styles.sectionLabel}>Limites de gasto por categoria</Text>
                {progress.map((p) => (
                  <GoalProgressBar key={p.goal.id} progress={p} />
                ))}
                </SurfaceCard>
              )}
            </>
          }
          renderItem={({ item }) => (
            <SurfaceCard style={styles.goalRow}>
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
            </SurfaceCard>
          )}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          goals.length === 0 ? (
            <EmptyState
              icon="flag"
              message="Nenhum limite por categoria"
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
              <Text style={formStyles.label}>Usar receitas reais do mês</Text>
              <Switch
                value={useActualIncome}
                onValueChange={setUseActualIncome}
                trackColor={{ false: colors.border, true: colors.primaryMuted }}
                thumbColor={useActualIncome ? colors.primary : colors.textSubtle}
              />
            </View>

            {!useActualIncome && (
              <FormField label="Receita mensal estimada (R$)">
                <CurrencyInput
                  valueCents={monthlyIncomeCents}
                  onChangeCents={setMonthlyIncomeCents}
                />
              </FormField>
            )}

            <View style={formStyles.fieldGroup}>
              <View style={styles.fieldHeader}>
                <Text style={formStyles.label}>Despesas fixas do mês (R$)</Text>
                <Pressable onPress={applyFixedSuggestion} hitSlop={8}>
                  <Text style={styles.suggestLink}>Sugerir</Text>
                </Pressable>
              </View>
              <Text style={formStyles.hintText}>
                Aluguel, internet, financiamentos — não entram no ritmo diário.
              </Text>
              <CurrencyInput
                valueCents={fixedExpensesCents}
                onChangeCents={setFixedExpensesCents}
              />
            </View>

            <FormField
              label={
                planMode === 'savings_goal'
                  ? 'Quero economizar por mês (R$)'
                  : 'Gasto máximo variável por mês (R$)'
              }
              error={planValidation.fieldError(planFormErrors.targetAmount)}
            >
              <CurrencyInput
                valueCents={targetAmountCents}
                onChangeCents={setTargetAmountCents}
                error={planValidation.fieldError(planFormErrors.targetAmount)}
              />
            </FormField>

            {targetAmountCents > 0 && (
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
                style={styles.flex1}
              />
            </View>
        </View>
      </AppBottomSheet>

      <AppBottomSheet visible={goalSheetOpen} onClose={() => setGoalSheetOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>
            {editing ? 'Editar limite' : 'Novo limite de gasto'}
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
              error={goalValidation.fieldError(goalFormErrors.category)}
            />
          )}

          <FormField
            label="Limite mensal (R$)"
            error={goalValidation.fieldError(goalFormErrors.limit)}
          >
            <CurrencyInput
              valueCents={limitCents}
              onChangeCents={setLimitCents}
              error={goalValidation.fieldError(goalFormErrors.limit)}
            />
          </FormField>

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
              style={styles.flex1}
            />
          </View>
        </View>
        </AppBottomSheet>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  planCard: { padding: spacing.md, gap: spacing.md, marginBottom: spacing.md },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planAction: { color: c.primary, fontSize: font.sm, fontWeight: '600' },
  planEmpty: { color: c.textMuted, fontSize: font.md, lineHeight: 22 },
  deactivateBtn: { alignSelf: 'flex-start', marginTop: spacing.xs },
  deactivateText: { color: c.textSubtle, fontSize: font.sm },
  progressCard: { padding: spacing.md, gap: spacing.md, marginBottom: spacing.md },
  sectionLabel: {
    color: c.textMuted,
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
  goalName: { color: c.text, fontSize: font.md, fontWeight: '600' },
  goalLimit: { color: c.textMuted, fontSize: font.sm },
  hintBlock: { marginTop: spacing.lg },
  hint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  sheet: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  sheetSubtitle: { color: c.textMuted, fontSize: font.md, lineHeight: 20 },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: c.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  toggleBtnActive: { backgroundColor: c.primaryMuted },
  toggleLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '600' },
  toggleLabelActive: { color: c.primary },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suggestLink: { color: c.primary, fontSize: font.sm, fontWeight: '600' },
  previewBox: {
    backgroundColor: c.primaryMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  previewLabel: { color: c.textMuted, fontSize: font.sm },
  previewValue: { color: c.primary, fontSize: font.lg, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
});
}

