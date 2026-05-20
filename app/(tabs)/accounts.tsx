import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import Animated from 'react-native-reanimated';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { colors, font, radius, spacing } from '@/constants/theme';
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
import { formatCurrency } from '@/utils/format';

export default function AccountsScreen() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthlyYield, setMonthlyYield] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('transactional');
  const [yieldType, setYieldType] = useState<YieldType>('cdi_percent');
  const [percentageOfCDI, setPercentageOfCDI] = useState('100');
  const [fixedAnnual, setFixedAnnual] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setAccounts(getAccounts());
    setTotalBalance(getTotalBalance());
    setMonthlyYield(getTotalEstimatedMonthlyYield());
  }, []);

  useFocusEffect(load);

  function resetForm() {
    setName('');
    setInitialBalance('');
    setAccountType('transactional');
    setYieldType('cdi_percent');
    setPercentageOfCDI('100');
    setFixedAnnual('');
  }

  function openCreate() {
    setEditingAccount(null);
    resetForm();
    setSheetVisible(true);
  }

  function openEdit(account: Account) {
    setEditingAccount(account);
    setName(account.name);
    setInitialBalance(
      account.initialBalance > 0 ? String(account.initialBalance) : ''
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

  function handleClose() {
    Keyboard.dismiss();
    setSheetVisible(false);
  }

  function parseBalance(raw: string): number {
    const parsed = parseFloat(raw.replace(',', '.'));
    return isNaN(parsed) ? 0 : parsed;
  }

  function buildInput() {
    const isYield = accountType === 'yield_account';
    return {
      name: name.trim(),
      initialBalance: parseBalance(initialBalance),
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

  function handleSave() {
    if (!name.trim()) return;
    const input = buildInput();

    if (
      input.accountType === 'yield_account' &&
      input.yieldType === 'cdi_percent' &&
      (input.percentageOfCDI == null || isNaN(input.percentageOfCDI))
    ) {
      return;
    }
    if (
      input.accountType === 'yield_account' &&
      input.yieldType === 'fixed_annual' &&
      (input.fixedAnnualRate == null || isNaN(input.fixedAnnualRate))
    ) {
      return;
    }

    setLoading(true);
    if (editingAccount) {
      updateAccount(editingAccount.id, input);
    } else {
      createAccount(input);
    }
    setLoading(false);
    Keyboard.dismiss();
    setSheetVisible(false);
    load();
  }

  function handleDelete() {
    if (!editingAccount) return;
    const account = editingAccount;

    Alert.alert(
      'Excluir conta',
      `Deseja excluir "${account.name}"? Todas as transações relacionadas também serão removidas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            try {
              deleteAccount(account.id);
              Keyboard.dismiss();
              setSheetVisible(false);
              load();
            } catch (e) {
              Alert.alert(
                'Erro',
                e instanceof Error ? e.message : 'Não foi possível excluir.'
              );
            }
          },
        },
      ]
    );
  }

  const isEditing = editingAccount !== null;
  const isYield = accountType === 'yield_account';
  const cdiPercent = getCdiAnnualRatePercent();
  const canSave =
    name.trim().length > 0 &&
    (initialBalance === '' || !isNaN(parseFloat(initialBalance.replace(',', '.')))) &&
    (!isYield ||
      (yieldType === 'cdi_percent' &&
        !isNaN(parseFloat(percentageOfCDI.replace(',', '.')))) ||
      (yieldType === 'fixed_annual' &&
        !isNaN(parseFloat(fixedAnnual.replace(',', '.')))));

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={accounts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Text style={styles.screenTitle}>Contas</Text>
            <Card style={styles.summaryCard}>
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
            </Card>
          </>
        }
        renderItem={({ item }) => (
          <AccountRow item={item} cdiPercent={cdiPercent} onPress={() => openEdit(item)} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="account-balance-wallet"
            message="Nenhuma conta ainda"
            subtitle='Toque em "+" para adicionar uma conta.'
          />
        }
      />

      <FAB onPress={openCreate} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            {isEditing ? 'Editar conta' : 'Nova conta'}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Nome da conta</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Nubank, Mercado Pago..."
              placeholderTextColor={colors.textSubtle}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Tipo</Text>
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
                <Text style={styles.inputLabel}>Rentabilidade</Text>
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
                <Text style={styles.inputHint}>
                  CDI global: {cdiPercent.toFixed(2)}% a.a. (ajuste na aba Invest.)
                </Text>
              </View>

              {yieldType === 'cdi_percent' ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>% do CDI</Text>
                  <TextInput
                    style={styles.input}
                    value={percentageOfCDI}
                    onChangeText={setPercentageOfCDI}
                    keyboardType="decimal-pad"
                    placeholder="105"
                    placeholderTextColor={colors.textSubtle}
                  />
                </View>
              ) : (
                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Taxa fixa (% a.a.)</Text>
                  <TextInput
                    style={styles.input}
                    value={fixedAnnual}
                    onChangeText={setFixedAnnual}
                    keyboardType="decimal-pad"
                    placeholder="12"
                    placeholderTextColor={colors.textSubtle}
                  />
                </View>
              )}
            </>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Saldo inicial</Text>
            <TextInput
              style={styles.input}
              value={initialBalance}
              onChangeText={setInitialBalance}
              placeholder="0,00"
              placeholderTextColor={colors.textSubtle}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
            <Text style={styles.inputHint}>
              Saldo atual = inicial + transações. Rendimento é apenas projeção.
            </Text>
          </View>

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
              disabled={!canSave}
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
        <Card style={styles.accountRow}>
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
        </Card>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 100, gap: spacing.sm },
  screenTitle: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.md,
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
  inputLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  inputHint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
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
