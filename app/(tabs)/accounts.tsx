import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

import Animated from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { formStyles } from '@/components/form/form-styles';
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
import {
  loadAccountsTabCache,
  type AccountsTabCache,
} from '@/services/tab-prefetch';
import { FAB } from '@/components/FAB';
import { tabScreenTitleBlock } from '@/constants/tab-screen-layout';
import { colors, font, radius, spacing } from '@/constants/theme';
import { useTabScreenLayout } from '@/hooks/useTabScreenLayout';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';
import {
  createAccount,
  deleteAccount,
  getAccounts,
  getTotalBalance,
  getTotalEstimatedMonthlyYield,
  updateAccount,
} from '@/services/accounts';
import { getCdiAnnualRatePercent } from '@/services/investment-settings';
import { Account, AccountType, YieldType } from '@/types';
import { yieldRateLabel } from '@/utils/account-yield-calculations';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { formatCurrency } from '@/utils/format';

function applyAccountsCache(
  data: AccountsTabCache,
  setters: {
    setAccounts: (v: Account[]) => void;
    setTotalBalance: (v: number) => void;
    setMonthlyYield: (v: number) => void;
  }
) {
  setters.setAccounts(data.accounts);
  setters.setTotalBalance(data.totalBalance);
  setters.setMonthlyYield(data.monthlyYield);
}

export default function AccountsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ edit?: string; create?: string }>();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useTabScreenLayout({ listGap: true });
  const { confirm, alert } = useConfirmDialog();
  const initial = getTabCache<AccountsTabCache>('accounts');
  const [accounts, setAccounts] = useState<Account[]>(initial?.accounts ?? []);
  const [totalBalance, setTotalBalance] = useState(initial?.totalBalance ?? 0);
  const [monthlyYield, setMonthlyYield] = useState(initial?.monthlyYield ?? 0);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [initialBalanceCents, setInitialBalanceCents] = useState(0);
  const [accountType, setAccountType] = useState<AccountType>('transactional');
  const [yieldType, setYieldType] = useState<YieldType>('cdi_percent');
  const [percentageOfCDI, setPercentageOfCDI] = useState('100');
  const [fixedAnnual, setFixedAnnual] = useState('');
  const [loading, setLoading] = useState(false);
  const { markAttempted, resetAttempted, fieldError } = useFormValidation();

  const refresh = useCallback(() => {
    const next = loadAccountsTabCache();
    setTabCache('accounts', next);
    applyAccountsCache(next, { setAccounts, setTotalBalance, setMonthlyYield });
  }, []);

  const { showPlaceholder } = useTabScreenFocus('accounts', refresh);
  const isSkeleton = showPlaceholder && accounts.length === 0;
  const listData = isSkeleton ? skeletonListKeys(4) : accounts;

  function resetForm() {
    setName('');
    setInitialBalanceCents(0);
    setAccountType('transactional');
    setYieldType('cdi_percent');
    setPercentageOfCDI('100');
    setFixedAnnual('');
    resetAttempted();
  }

  function openCreate() {
    setEditingAccount(null);
    resetForm();
    setSheetVisible(true);
  }

  function openEdit(account: Account) {
    setEditingAccount(account);
    setName(account.name);
    setInitialBalanceCents(
      account.initialBalance > 0 ? reaisToCents(account.initialBalance) : 0
    );
    setAccountType(account.accountType);
    setYieldType(account.yieldType ?? 'cdi_percent');
    setPercentageOfCDI(
      account.percentageOfCDI != null ? String(account.percentageOfCDI) : '100'
    );
    setFixedAnnual(
      account.fixedAnnualRate != null
        ? String(
            (account.fixedAnnualRate > 1
              ? account.fixedAnnualRate
              : account.fixedAnnualRate * 100
            ).toFixed(2)
          )
        : ''
    );
    setSheetVisible(true);
  }

  // Deep link from details screen: / (tabs)/accounts?edit=<id>
  React.useEffect(() => {
    if (params.create === '1') {
      openCreate();
      router.setParams({ create: undefined });
      return;
    }

    const raw = params.edit;
    if (!raw) return;
    const id = Number(raw);
    if (!Number.isFinite(id)) return;
    const found = accounts.find((a) => a.id === id);
    if (found) {
      openEdit(found);
    }
    router.setParams({ edit: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.create, params.edit, accounts]);

  function handleClose() {
    Keyboard.dismiss();
    setSheetVisible(false);
  }

  function buildInput() {
    const isYield = accountType === 'yield_account';
    return {
      name: name.trim(),
      initialBalance: centsToReais(initialBalanceCents),
      accountType,
      yieldType: isYield ? yieldType : null,
      percentageOfCDI:
        isYield && yieldType === 'cdi_percent'
          ? parseFloat(percentageOfCDI.replace(',', '.'))
          : null,
      fixedAnnualRate:
        isYield && yieldType === 'fixed_annual'
          ? parseFloat(fixedAnnual.replace(',', '.'))
          : null,
    };
  }

  const isEditing = editingAccount !== null;
  const isYield = accountType === 'yield_account';
  const cdiPercent = getCdiAnnualRatePercent();

  const formErrors = useMemo(() => {
    const errors: {
      name?: string;
      percentageOfCDI?: string;
      fixedAnnual?: string;
      initialBalance?: string;
    } = {};

    if (!name.trim()) errors.name = 'Campo obrigatório';

    if (isYield && yieldType === 'cdi_percent') {
      const parsed = parseFloat(percentageOfCDI.replace(',', '.'));
      if (isNaN(parsed) || parsed <= 0) {
        errors.percentageOfCDI = percentageOfCDI.trim()
          ? 'Informe um valor válido'
          : 'Campo obrigatório';
      }
    }

    if (isYield && yieldType === 'fixed_annual') {
      const parsed = parseFloat(fixedAnnual.replace(',', '.'));
      if (isNaN(parsed) || parsed <= 0) {
        errors.fixedAnnual = fixedAnnual.trim()
          ? 'Informe um valor válido'
          : 'Campo obrigatório';
      }
    }

    return errors;
  }, [
    name,
    isYield,
    yieldType,
    percentageOfCDI,
    fixedAnnual,
  ]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleSave() {
    markAttempted();
    if (hasFormErrors) return;

    const input = buildInput();
    setLoading(true);
    if (editingAccount) {
      updateAccount(editingAccount.id, input);
    } else {
      createAccount(input);
    }
    setLoading(false);
    Keyboard.dismiss();
    setSheetVisible(false);
    refresh();
  }

  function handleDelete() {
    if (!editingAccount) return;
    const account = editingAccount;

    confirm({
      title: 'Excluir conta',
      message: `Deseja excluir "${account.name}"? Todas as transações relacionadas também serão removidas.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        try {
          deleteAccount(account.id);
          Keyboard.dismiss();
          setSheetVisible(false);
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

  return (
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={[tabLayout.listStyle, listStyle]}
        data={listData}
        keyExtractor={(item) => (isSkeleton ? item : String((item as Account).id))}
        contentContainerStyle={tabLayout.contentContainerStyle}
        {...tabLayout.flatListProps}
        ListHeaderComponent={
          isSkeleton ? (
            <TabListSkeletonHeader variant="accounts" />
          ) : (
            <>
              <Text style={styles.screenTitle}>Contas</Text>
              <SurfaceCard variant="elevated" style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Saldo disponível</Text>
                <Text
                  style={[
                    styles.summaryValue,
                    { color: totalBalance >= 0 ? colors.income : colors.expense },
                  ]}
                >
                  {formatCurrency(totalBalance)}
                </Text>
                {monthlyYield > 0 && (
                  <View style={styles.yieldSummary}>
                    <MaterialIcons name="trending-up" size={14} color={colors.textMuted} />
                    <Text style={styles.yieldSummaryText}>
                      Rendimento estimado mensal: {formatCurrency(monthlyYield)}
                    </Text>
                  </View>
                )}
                <Text style={styles.summaryHint}>
                  Projeção local · não altera saldo real · CDI {cdiPercent.toFixed(2)}% a.a.
                </Text>
              </SurfaceCard>
            </>
          )
        }
        renderItem={({ item }) =>
          isSkeleton ? (
            <TabListSkeletonRow variant="list" />
          ) : (
            <AccountRow
              item={item as Account}
              cdiPercent={cdiPercent}
              onPress={() => router.push(`/account/${(item as Account).id}`)}
            />
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          isSkeleton ? null : (
            <EmptyState
              icon="account-balance-wallet"
              message="Nenhuma conta ainda"
              subtitle='Toque em "+" para adicionar uma conta.'
            />
          )
        }
      />

      <FAB onPress={openCreate} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            {isEditing ? 'Editar conta' : 'Nova conta'}
          </Text>

          <FormField label="Nome da conta" error={fieldError(formErrors.name)}>
            <FormInput
              value={name}
              onChangeText={setName}
              placeholder="Ex: Nubank, Mercado Pago..."
              returnKeyType="next"
              error={fieldError(formErrors.name)}
            />
          </FormField>

          <View style={styles.fieldGroup}>
            <Text style={formStyles.label}>Tipo</Text>
            <View style={styles.typeToggle}>
              <Pressable
                onPress={() => setAccountType('transactional')}
                style={[
                  styles.typeBtn,
                  accountType === 'transactional' && styles.typeBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.typeBtnLabel,
                    accountType === 'transactional' && styles.typeBtnLabelActive,
                  ]}
                >
                  Comum
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setAccountType('yield_account')}
                style={[
                  styles.typeBtn,
                  accountType === 'yield_account' && styles.typeBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.typeBtnLabel,
                    accountType === 'yield_account' && styles.typeBtnLabelActive,
                  ]}
                >
                  Remunerada
                </Text>
              </Pressable>
            </View>
          </View>

          {isYield && (
            <>
              <View style={styles.fieldGroup}>
                <Text style={formStyles.label}>Rentabilidade</Text>
                <View style={styles.typeToggle}>
                  <Pressable
                    onPress={() => setYieldType('cdi_percent')}
                    style={[
                      styles.typeBtn,
                      yieldType === 'cdi_percent' && styles.typeBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeBtnLabel,
                        yieldType === 'cdi_percent' && styles.typeBtnLabelActive,
                      ]}
                    >
                      % do CDI
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setYieldType('fixed_annual')}
                    style={[
                      styles.typeBtn,
                      yieldType === 'fixed_annual' && styles.typeBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeBtnLabel,
                        yieldType === 'fixed_annual' && styles.typeBtnLabelActive,
                      ]}
                    >
                      Taxa fixa
                    </Text>
                  </Pressable>
                </View>
                <Text style={formStyles.hintText}>
                  CDI global: {cdiPercent.toFixed(2)}% a.a. (ajuste na aba Invest.)
                </Text>
              </View>

              {yieldType === 'cdi_percent' ? (
                <FormField label="% do CDI" error={fieldError(formErrors.percentageOfCDI)}>
                  <FormInput
                    value={percentageOfCDI}
                    onChangeText={setPercentageOfCDI}
                    keyboardType="decimal-pad"
                    placeholder="105"
                    error={fieldError(formErrors.percentageOfCDI)}
                  />
                </FormField>
              ) : (
                <FormField label="Taxa fixa (% a.a.)" error={fieldError(formErrors.fixedAnnual)}>
                  <FormInput
                    value={fixedAnnual}
                    onChangeText={setFixedAnnual}
                    keyboardType="decimal-pad"
                    placeholder="12"
                    error={fieldError(formErrors.fixedAnnual)}
                  />
                </FormField>
              )}
            </>
          )}

          <FormField
            label="Saldo inicial"
            error={fieldError(formErrors.initialBalance)}
            hint="Saldo atual = inicial + transações. Rendimento é apenas projeção."
          >
            <CurrencyInput
              valueCents={initialBalanceCents}
              onChangeCents={setInitialBalanceCents}
              returnKeyType="done"
              onSubmitEditing={handleSave}
              error={fieldError(formErrors.initialBalance)}
            />
          </FormField>

          <View style={styles.actions}>
            <Button
              label="Cancelar"
              onPress={handleClose}
              variant="ghost"
              style={styles.flex1}
            />
            <Button
              label={isEditing ? 'Salvar' : 'Criar'}
              onPress={handleSave}
              loading={loading}
              style={styles.flex1}
            />
          </View>

          {isEditing && (
            <Pressable onPress={handleDelete} style={styles.deleteBtn}>
              <MaterialIcons name="delete-outline" size={18} color={colors.expense} />
              <Text style={styles.deleteBtnLabel}>Excluir conta</Text>
            </Pressable>
          )}
        </View>
      </AppBottomSheet>
    </SafeAreaView>
  );
}

function AccountRow({
  item,
  cdiPercent,
  onPress,
}: {
  item: Account;
  cdiPercent: number;
  onPress: () => void;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation('card');
  const rateLabel = item.yieldEnabled
    ? yieldRateLabel(item, cdiPercent)
    : null;

  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onPress();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={animatedStyle}>
        <SurfaceCard style={styles.accountRow}>
          <View
            style={[
              styles.accountIcon,
              item.yieldEnabled && styles.accountIconYield,
            ]}
          >
            <MaterialIcons
              name={item.yieldEnabled ? 'savings' : 'account-balance-wallet'}
              size={20}
              color={item.yieldEnabled ? colors.income : colors.primary}
            />
          </View>
          <View style={styles.accountInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.accountName}>{item.name}</Text>
              {item.yieldEnabled && (
                <View style={styles.yieldBadge}>
                  <Text style={styles.yieldBadgeText}>Remunerada</Text>
                </View>
              )}
            </View>
            {rateLabel ? (
              <Text style={styles.accountRate}>{rateLabel}</Text>
            ) : (
              <Text style={styles.accountInitial}>
                Inicial: {formatCurrency(item.initialBalance)}
              </Text>
            )}
            {item.yieldEnabled && (item.estimatedMonthlyYield ?? 0) > 0 && (
              <Text style={styles.accountYield}>
                ~{formatCurrency(item.estimatedMonthlyYield!)}/mês estimado
              </Text>
            )}
          </View>
          <View style={styles.accountRight}>
            <Text
              style={[
                styles.accountBalance,
                { color: item.currentBalance >= 0 ? colors.income : colors.expense },
              ]}
            >
              {formatCurrency(item.currentBalance)}
            </Text>
            <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
          </View>
        </SurfaceCard>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screenTitle: {
    ...tabScreenTitleBlock,
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
  },
  summaryCard: { padding: spacing.lg, gap: spacing.xs, marginBottom: spacing.md },
  summaryLabel: { color: colors.textMuted, fontSize: font.sm },
  summaryValue: { fontSize: font.xxl, fontWeight: '700', letterSpacing: -0.5 },
  yieldSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  yieldSummaryText: { color: colors.textMuted, fontSize: font.sm },
  summaryHint: { color: colors.textSubtle, fontSize: font.sm, marginTop: spacing.xs },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  accountIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountIconYield: {
    backgroundColor: `${colors.income}22`,
  },
  accountInfo: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  accountName: { color: colors.text, fontSize: font.lg, fontWeight: '500' },
  yieldBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: `${colors.income}18`,
    borderWidth: 1,
    borderColor: `${colors.income}33`,
  },
  yieldBadgeText: { color: colors.income, fontSize: font.sm - 1, fontWeight: '500' },
  accountInitial: { color: colors.textSubtle, fontSize: font.sm },
  accountRate: { color: colors.textMuted, fontSize: font.sm },
  accountYield: { color: colors.textSubtle, fontSize: font.sm },
  accountRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  accountBalance: { fontSize: font.lg, fontWeight: '600' },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: {
    color: colors.text,
    fontSize: font.xl,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  fieldGroup: { gap: spacing.xs },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  typeBtnActive: { backgroundColor: colors.primaryMuted },
  typeBtnLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  typeBtnLabelActive: { color: colors.primary },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  deleteBtnLabel: { color: colors.expense, fontSize: font.md, fontWeight: '500' },
});
