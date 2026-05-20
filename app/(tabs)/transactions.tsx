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
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getAccounts } from '@/services/accounts';
import { createTransaction, getTransactions } from '@/services/transactions';
import { Account, Transaction, TransactionType } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [type, setType] = useState<TransactionType>('income');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setTransactions(getTransactions());
    const accs = getAccounts();
    setAccounts(accs);
    if (accs.length > 0 && selectedAccountId === null) {
      setSelectedAccountId(accs[0].id);
    }
  }, [selectedAccountId]);

  useFocusEffect(load);

  function openSheet() {
    setAmount('');
    setDescription('');
    setType('income');
    setSheetVisible(true);
  }

  function handleClose() {
    Keyboard.dismiss();
    setSheetVisible(false);
  }

  function handleCreate() {
    const parsed = parseFloat(amount.replace(',', '.'));
    if (!selectedAccountId || isNaN(parsed) || parsed <= 0 || !description.trim()) return;

    setLoading(true);
    createTransaction(selectedAccountId, type, parsed, description.trim());
    setLoading(false);
    Keyboard.dismiss();
    setSheetVisible(false);
    load();
  }

  const canSubmit =
    !!selectedAccountId &&
    !!description.trim() &&
    parseFloat(amount.replace(',', '.')) > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={transactions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<Text style={styles.screenTitle}>Transações</Text>}
        renderItem={({ item }) => <TransactionRow item={item} />}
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
              onPress={() => setType('income')}
              style={[styles.typeBtn, type === 'income' && styles.typeBtnIncome]}
            >
              <MaterialIcons
                name="arrow-downward"
                size={16}
                color={type === 'income' ? '#000' : colors.textMuted}
              />
              <Text style={[styles.typeBtnLabel, type === 'income' && styles.typeBtnLabelDark]}>
                Entrada
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setType('expense')}
              style={[styles.typeBtn, type === 'expense' && styles.typeBtnExpense]}
            >
              <MaterialIcons
                name="arrow-upward"
                size={16}
                color={type === 'expense' ? '#fff' : colors.textMuted}
              />
              <Text style={[styles.typeBtnLabel, type === 'expense' && styles.typeBtnLabelLight]}>
                Saída
              </Text>
            </Pressable>
          </View>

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
            <Text style={styles.inputLabel}>Descrição</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Ex: Supermercado, Salário..."
              placeholderTextColor={colors.textSubtle}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />
          </View>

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
    </SafeAreaView>
  );
}

function TransactionRow({ item }: { item: Transaction }) {
  const isIncome = item.type === 'income';
  return (
    <Card style={styles.txRow}>
      <View
        style={[
          styles.txIcon,
          { backgroundColor: isIncome ? `${colors.income}22` : `${colors.expense}22` },
        ]}
      >
        <MaterialIcons
          name={isIncome ? 'arrow-downward' : 'arrow-upward'}
          size={18}
          color={isIncome ? colors.income : colors.expense}
        />
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txDesc} numberOfLines={1}>{item.description}</Text>
        <Text style={styles.txMeta}>{item.accountName} · {formatDate(item.createdAt)}</Text>
      </View>
      <Text style={[styles.txAmount, { color: isIncome ? colors.income : colors.expense }]}>
        {isIncome ? '+' : '-'} {formatCurrency(item.amount)}
      </Text>
    </Card>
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
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  txIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  txInfo: { flex: 1, gap: 2 },
  txDesc: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  txMeta: { color: colors.textMuted, fontSize: font.sm },
  txAmount: { fontSize: font.md, fontWeight: '600' },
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
  typeBtnLabel: { fontSize: font.md, fontWeight: '600', color: colors.textMuted },
  typeBtnLabelDark: { color: '#000' },
  typeBtnLabelLight: { color: '#fff' },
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
