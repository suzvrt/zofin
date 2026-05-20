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
  updateAccount,
} from '@/services/accounts';
import { Account } from '@/types';
import { formatCurrency } from '@/utils/format';

export default function AccountsScreen() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setAccounts(getAccounts());
    setTotalBalance(getTotalBalance());
  }, []);

  useFocusEffect(load);

  function openCreate() {
    setEditingAccount(null);
    setName('');
    setInitialBalance('');
    setSheetVisible(true);
  }

  function openEdit(account: Account) {
    setEditingAccount(account);
    setName(account.name);
    setInitialBalance(account.initialBalance > 0 ? String(account.initialBalance) : '');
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

  function handleSave() {
    if (!name.trim()) return;
    const balance = parseBalance(initialBalance);
    setLoading(true);

    if (editingAccount) {
      updateAccount(editingAccount.id, name.trim(), balance);
    } else {
      createAccount(name.trim(), balance);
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
  const canSave =
    name.trim().length > 0 &&
    (initialBalance === '' || !isNaN(parseFloat(initialBalance.replace(',', '.'))));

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
              <Text style={styles.summaryLabel}>Total consolidado</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: totalBalance >= 0 ? colors.income : colors.expense },
                ]}
              >
                {formatCurrency(totalBalance)}
              </Text>
            </Card>
          </>
        }
        renderItem={({ item }) => (
          <AccountRow item={item} onPress={() => openEdit(item)} />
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
              placeholder="Ex: Nubank, Carteira..."
              placeholderTextColor={colors.textSubtle}
              returnKeyType="next"
            />
          </View>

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
              O saldo atual é calculado com base neste valor e nas transações.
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

function AccountRow({ item, onPress }: { item: Account; onPress: () => void }) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation('card');
  return (
    <Pressable
      onPress={() => { haptic.select(); onPress(); }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={animatedStyle}>
      <Card style={styles.accountRow}>
        <View style={styles.accountIcon}>
          <MaterialIcons name="account-balance-wallet" size={20} color={colors.primary} />
        </View>
        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{item.name}</Text>
          <Text style={styles.accountInitial}>
            Inicial: {formatCurrency(item.initialBalance)}
          </Text>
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
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  accountIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary}1A`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInfo: { flex: 1, gap: 2 },
  accountName: { color: colors.text, fontSize: font.lg, fontWeight: '500' },
  accountInitial: { color: colors.textSubtle, fontSize: font.sm },
  accountRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  accountBalance: { fontSize: font.lg, fontWeight: '600' },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700', marginBottom: spacing.xs },
  fieldGroup: { gap: spacing.xs },
  inputLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  inputHint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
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
