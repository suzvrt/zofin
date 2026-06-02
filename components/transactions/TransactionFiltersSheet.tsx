import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { CategoryPicker } from '@/components/CategoryPicker';
import { Button } from '@/components/Button';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getAccounts } from '@/services/accounts';
import {
  DEFAULT_TRANSACTION_LIST_FILTERS,
  type TransactionDirectionFilter,
  type TransactionListFilters,
} from '@/services/financial/transaction-list-filters';

type Props = {
  visible: boolean;
  direction: TransactionDirectionFilter;
  filters: TransactionListFilters;
  onClose: () => void;
  onApply: (direction: TransactionDirectionFilter, filters: TransactionListFilters) => void;
};

const DIRECTION_OPTIONS: { id: TransactionDirectionFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'income', label: 'Entradas' },
  { id: 'expense', label: 'Saídas' },
];

export function TransactionFiltersSheet({
  visible,
  direction,
  filters,
  onClose,
  onApply,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [draftDirection, setDraftDirection] = useState(direction);
  const [draftFilters, setDraftFilters] = useState(filters);

  useEffect(() => {
    if (!visible) return;
    setDraftDirection(direction);
    setDraftFilters(filters);
  }, [visible, direction, filters]);

  const accounts = useMemo(() => getAccounts(), [visible]);

  const handleApply = () => {
    onApply(draftDirection, {
      ...DEFAULT_TRANSACTION_LIST_FILTERS,
      ...draftFilters,
      direction: draftDirection,
    });
    onClose();
  };

  const handleClear = () => {
    setDraftDirection('all');
    setDraftFilters(DEFAULT_TRANSACTION_LIST_FILTERS);
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Filtrar transações</Text>

        <FormField label="Tipo">
          <View style={styles.directionRow}>
            {DIRECTION_OPTIONS.map((option) => {
              const active = draftDirection === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => setDraftDirection(option.id)}
                  style={[styles.directionChip, active && styles.directionChipActive]}
                >
                  <Text
                    style={[styles.directionLabel, active && styles.directionLabelActive]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FormField>

        <FormField label="Conta">
          <View style={styles.accountRow}>
            <Pressable
              onPress={() => setDraftFilters((f) => ({ ...f, accountId: null }))}
              style={[
                styles.accountChip,
                draftFilters.accountId == null && styles.accountChipActive,
              ]}
            >
              <Text
                style={[
                  styles.accountLabel,
                  draftFilters.accountId == null && styles.accountLabelActive,
                ]}
              >
                Todas
              </Text>
            </Pressable>
            {accounts.map((account) => {
              const active = draftFilters.accountId === account.id;
              return (
                <Pressable
                  key={account.id}
                  onPress={() => setDraftFilters((f) => ({ ...f, accountId: account.id }))}
                  style={[styles.accountChip, active && styles.accountChipActive]}
                >
                  <Text
                    style={[styles.accountLabel, active && styles.accountLabelActive]}
                    numberOfLines={1}
                  >
                    {account.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FormField>

        <FormField label="Categoria">
          <CategoryPicker
            value={
              draftFilters.categoryId === 'uncategorized'
                ? null
                : typeof draftFilters.categoryId === 'number'
                  ? draftFilters.categoryId
                  : null
            }
            onChange={(categoryId) =>
              setDraftFilters((f) => ({ ...f, categoryId: categoryId ?? null }))
            }
          />
          <Pressable
            onPress={() =>
              setDraftFilters((f) => ({
                ...f,
                categoryId: f.categoryId === 'uncategorized' ? null : 'uncategorized',
              }))
            }
            style={styles.uncategorizedRow}
          >
            <Text
              style={[
                styles.uncategorizedLabel,
                draftFilters.categoryId === 'uncategorized' && styles.uncategorizedLabelActive,
              ]}
            >
              Somente sem categoria
            </Text>
          </Pressable>
        </FormField>

        <FormField label="Busca" hint="Mínimo 2 caracteres">
          <FormInput
            value={draftFilters.search ?? ''}
            onChangeText={(search) => setDraftFilters((f) => ({ ...f, search }))}
            placeholder="Descrição"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </FormField>

        <View style={styles.actions}>
          <Button label="Limpar" variant="ghost" onPress={handleClear} style={styles.actionBtn} />
          <Button label="Aplicar" onPress={handleApply} style={styles.actionBtn} />
        </View>
      </ScrollView>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  title: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  directionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  directionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  directionChipActive: {
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  directionLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  directionLabelActive: {
    color: c.primary,
  },
  accountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  accountChip: {
    maxWidth: '100%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  accountChipActive: {
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  accountLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  accountLabelActive: {
    color: c.primary,
  },
  uncategorizedRow: {
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },
  uncategorizedLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  uncategorizedLabelActive: {
    color: c.primary,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});
}

