import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import {
  CategorizeTransactionSheet,
  type CategorizeTarget,
} from '@/components/CategorizeTransactionSheet';
import { CategoryPicker } from '@/components/CategoryPicker';
import { EmptyState } from '@/components/EmptyState';
import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { FAB } from '@/components/FAB';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getAccounts } from '@/services/accounts';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { createTransaction, createTransfer, getTransactions } from '@/services/transactions';
import { Account, Transaction, TransactionType } from '@/types';
import { useTransactionDelete } from '@/hooks/useTransactionDelete';

type SheetMode = TransactionType | 'transfer';
import { accountTransactionToCategorizeTarget } from '@/utils/categorization';

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [sheetMode, setSheetMode] = useState<SheetMode>('income');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [categorizeTarget, setCategorizeTarget] = useState<CategorizeTarget | null>(null);

  const load = useCallback(() => {
    setTransactions(getTransactions());
    const accs = getAccounts();
    setAccounts(accs);
    if (accs.length > 0) {
      if (selectedAccountId === null) setSelectedAccountId(accs[0].id);
      if (toAccountId === null && accs.length > 1) setToAccountId(accs[1].id);
      else if (toAccountId === null) setToAccountId(accs[0].id);
    }
  }, [selectedAccountId, toAccountId]);

  useFocusEffect(load);

  const { promptDeleteAccount } = useTransactionDelete(load);

  function openSheet() {
    setAmount('');
    setDescription('');
    setCategoryId(null);
    setSheetMode('income');
    setSheetVisible(true);
  }

  function handleClose() {
    Keyboard.dismiss();
    setSheetVisible(false);
  }

  function handleCreate() {
    const parsed = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;

    setLoading(true);
    try {
      if (sheetMode === 'transfer') {
        if (!selectedAccountId || !toAccountId || selectedAccountId === toAccountId) {
          setLoading(false);
          return;
        }
        createTransfer(
          selectedAccountId,
          toAccountId,
          parsed,
          description.trim() || undefined
        );
      } else {
        if (!selectedAccountId || !description.trim()) {
          setLoading(false);
          return;
        }
        createTransaction(
          selectedAccountId,
          sheetMode,
          parsed,
          description.trim(),
          sheetMode === 'expense' ? categoryId : undefined
        );
      }
      Keyboard.dismiss();
      setSheetVisible(false);
      load();
    } catch {
      // erro exibido via validação do formulário
    } finally {
      setLoading(false);
    }
  }

  const parsedAmount = parseFloat(amount.replace(',', '.'));
  const canSubmit =
    sheetMode === 'transfer'
      ? !!selectedAccountId &&
        !!toAccountId &&
        selectedAccountId !== toAccountId &&
        parsedAmount > 0
      : !!selectedAccountId &&
        !!description.trim() &&
        parsedAmount > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={transactions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<Text style={styles.screenTitle}>Transações</Text>}
        renderItem={({ item }) => {
          const target = accountTransactionToCategorizeTarget(item);
          return (
            <FinancialActivityRow
              variant="account"
              item={item}
              onPress={
                target && canCategorizeTransactionType(item.transactionType)
                  ? () => setCategorizeTarget(target)
                  : undefined
              }
              onLongPress={() => promptDeleteAccount(item)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-long"
            message="Nenhuma transação"
            subtitle='Toque em "+" para registrar uma transação.'
          />
        }
      />

      <FAB onPress={openSheet} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Nova transação</Text>

          <View style={styles.typeToggle}>
            <Pressable
              onPress={() => setSheetMode('income')}
              style={[styles.typeBtn, sheetMode === 'income' && styles.typeBtnIncome]}
            >
              <MaterialIcons
                name="arrow-downward"
                size={16}
                color={sheetMode === 'income' ? '#000' : colors.textMuted}
              />
              <Text
                style={[styles.typeBtnLabel, sheetMode === 'income' && styles.typeBtnLabelDark]}
              >
                Entrada
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSheetMode('expense')}
              style={[styles.typeBtn, sheetMode === 'expense' && styles.typeBtnExpense]}
            >
              <MaterialIcons
                name="arrow-upward"
                size={16}
                color={sheetMode === 'expense' ? '#fff' : colors.textMuted}
              />
              <Text
                style={[styles.typeBtnLabel, sheetMode === 'expense' && styles.typeBtnLabelLight]}
              >
                Saída
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSheetMode('transfer')}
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

          {sheetMode === 'transfer' ? (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>De</Text>
                {accounts.length === 0 ? (
                  <Text style={styles.noAccounts}>Nenhuma conta cadastrada.</Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipScroll}
                  >
                    {accounts.map((acc) => (
                      <Pressable
                        key={acc.id}
                        onPress={() => setSelectedAccountId(acc.id)}
                        style={[styles.chip, selectedAccountId === acc.id && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            selectedAccountId === acc.id && styles.chipLabelActive,
                          ]}
                        >
                          {acc.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Para</Text>
                {accounts.length < 2 ? (
                  <Text style={styles.noAccounts}>
                    Cadastre pelo menos duas contas para transferir.
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipScroll}
                  >
                    {accounts.map((acc) => (
                      <Pressable
                        key={acc.id}
                        onPress={() => setToAccountId(acc.id)}
                        style={[styles.chip, toAccountId === acc.id && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            toAccountId === acc.id && styles.chipLabelActive,
                          ]}
                        >
                          {acc.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
                {selectedAccountId != null &&
                  toAccountId != null &&
                  selectedAccountId === toAccountId && (
                    <Text style={styles.transferHint}>Escolha contas diferentes.</Text>
                  )}
              </View>
            </>
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Conta</Text>
              {accounts.length === 0 ? (
                <Text style={styles.noAccounts}>Nenhuma conta cadastrada.</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  {accounts.map((acc) => (
                    <Pressable
                      key={acc.id}
                      onPress={() => setSelectedAccountId(acc.id)}
                      style={[styles.chip, selectedAccountId === acc.id && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          selectedAccountId === acc.id && styles.chipLabelActive,
                        ]}
                      >
                        {acc.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Valor (R$)</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              placeholderTextColor={colors.textSubtle}
              keyboardType="decimal-pad"
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>
              {sheetMode === 'transfer' ? 'Descrição (opcional)' : 'Descrição'}
            </Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder={
                sheetMode === 'transfer'
                  ? 'Ex: Reserva de emergência...'
                  : 'Ex: Supermercado, Salário...'
              }
              placeholderTextColor={colors.textSubtle}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />
          </View>

          {sheetMode === 'transfer' && (
            <Text style={styles.transferNote}>
              Não entra em gastos do mês — apenas move saldo entre suas contas.
            </Text>
          )}

          {sheetMode === 'expense' && (
            <CategoryPicker value={categoryId} onChange={setCategoryId} />
          )}

          <View style={styles.actions}>
            <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
            <Button
              label="Salvar"
              onPress={handleCreate}
              loading={loading}
              disabled={!canSubmit}
              style={styles.flex1}
            />
          </View>
        </View>
      </AppBottomSheet>

      <CategorizeTransactionSheet
        visible={categorizeTarget != null}
        target={categorizeTarget}
        onClose={() => setCategorizeTarget(null)}
        onSaved={load}
      />
    </SafeAreaView>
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
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700', marginBottom: spacing.xs },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  typeBtnIncome: { backgroundColor: colors.income },
  typeBtnExpense: { backgroundColor: colors.expense },
  typeBtnTransfer: { backgroundColor: colors.primaryMuted },
  typeBtnLabel: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted },
  typeBtnLabelDark: { color: '#000' },
  typeBtnLabelLight: { color: '#fff' },
  typeBtnLabelTransfer: { color: colors.primary },
  transferHint: { color: colors.expense, fontSize: font.sm },
  transferNote: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  fieldGroup: { gap: spacing.xs },
  inputLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  noAccounts: { color: colors.expense, fontSize: font.sm },
  chipScroll: { flexGrow: 0 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: { backgroundColor: `${colors.primary}22`, borderColor: colors.primary },
  chipLabel: { color: colors.textMuted, fontSize: font.md, fontWeight: '500' },
  chipLabelActive: { color: colors.primary, fontWeight: '600' },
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
});
