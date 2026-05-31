import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { colors, font, radius, spacing } from '@/constants/theme';
import { getAccounts } from '@/services/accounts';
import { getCategories } from '@/services/category-services/categories';
import { PERIOD_PRESETS } from '@/services/analytics-helpers/period';
import {
  DEFAULT_TRANSACTION_LIST_FILTERS,
  type TransactionListFilters,
} from '@/services/financial/transaction-list-filters';
import type { TransactionDirectionFilter } from '@/services/financial/transaction-list-filters';
import type { TransactionPeriodPresetId } from '@/utils/transactions-list-query';
import type { Account } from '@/types';
import type { Category } from '@/types/categories';

export type TransactionFiltersApplyPayload = {
  direction: TransactionDirectionFilter;
  periodPreset: TransactionPeriodPresetId;
  filters: TransactionListFilters;
};

type Props = {
  visible: boolean;
  direction: TransactionDirectionFilter;
  periodPreset: TransactionPeriodPresetId;
  filters: TransactionListFilters;
  onClose: () => void;
  onApply: (payload: TransactionFiltersApplyPayload) => void;
};

type CategoryFilterValue = TransactionListFilters['categoryId'];

const DIRECTION_OPTIONS: { id: TransactionDirectionFilter; label: string }[] = [
  { id: 'all', label: 'Qualquer' },
  { id: 'income', label: 'Entradas' },
  { id: 'expense', label: 'Saídas' },
];

const PERIOD_ANY = { id: 'all' as const, label: 'Qualquer período' };

function FilterSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function ChipScroller({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipScroller}
    >
      {children}
    </ScrollView>
  );
}

export function TransactionsFilterSheet({
  visible,
  direction,
  periodPreset,
  filters,
  onClose,
  onApply,
}: Props) {
  const accounts = useMemo(() => getAccounts(), [visible]);
  const categories = useMemo(() => getCategories({ activeOnly: true }), [visible]);

  const [draftDirection, setDraftDirection] = useState<TransactionDirectionFilter>('all');
  const [draftPeriod, setDraftPeriod] = useState<TransactionPeriodPresetId>('all');
  const [draftAccountId, setDraftAccountId] = useState<number | null>(null);
  const [draftCategoryId, setDraftCategoryId] = useState<CategoryFilterValue>(null);
  const [draftSearch, setDraftSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    setDraftDirection(direction);
    setDraftPeriod(periodPreset);
    setDraftAccountId(filters.accountId ?? null);
    setDraftCategoryId(filters.categoryId ?? null);
    setDraftSearch(filters.search ?? '');
  }, [visible, direction, periodPreset, filters]);

  function handleClear() {
    onApply({
      direction: 'all',
      periodPreset: 'all',
      filters: DEFAULT_TRANSACTION_LIST_FILTERS,
    });
    onClose();
  }

  function handleApply() {
    onApply({
      direction: draftDirection,
      periodPreset: draftPeriod,
      filters: {
        accountId: draftAccountId,
        categoryId: draftCategoryId,
        search: draftSearch.trim(),
      },
    });
    onClose();
  }

  return (
    <AppBottomSheet visible={visible} onClose={onClose}>
      <View style={styles.sheetContent}>
        <Text style={styles.title}>Filtrar transações</Text>
        <Text style={styles.subtitle}>
          Refine entradas, saídas, período, conta, categoria ou descrição.
        </Text>

        <FilterSection title="Tipo de movimentação">
          <ChipScroller>
            {DIRECTION_OPTIONS.map((opt) => (
              <FilterChip
                key={opt.id}
                label={opt.label}
                active={draftDirection === opt.id}
                onPress={() => setDraftDirection(opt.id)}
              />
            ))}
          </ChipScroller>
        </FilterSection>

        <FilterSection title="Período">
          <ChipScroller>
            <FilterChip
              label={PERIOD_ANY.label}
              active={draftPeriod === PERIOD_ANY.id}
              onPress={() => setDraftPeriod(PERIOD_ANY.id)}
            />
            {PERIOD_PRESETS.map((preset) => (
              <FilterChip
                key={preset.id}
                label={preset.label}
                active={draftPeriod === preset.id}
                onPress={() => setDraftPeriod(preset.id)}
              />
            ))}
          </ChipScroller>
        </FilterSection>

        <FilterSection
          title="Conta"
          hint="Inclui compras nos cartões vinculados à conta."
        >
          <ChipScroller>
            <FilterChip
              label="Qualquer conta"
              active={draftAccountId == null}
              onPress={() => setDraftAccountId(null)}
            />
            {accounts.map((acc: Account) => (
              <FilterChip
                key={acc.id}
                label={acc.name}
                active={draftAccountId === acc.id}
                onPress={() => setDraftAccountId(acc.id)}
              />
            ))}
          </ChipScroller>
        </FilterSection>

        <FilterSection title="Categoria">
          <ChipScroller>
            <FilterChip
              label="Qualquer categoria"
              active={draftCategoryId == null}
              onPress={() => setDraftCategoryId(null)}
            />
            <FilterChip
              label="Sem categoria"
              active={draftCategoryId === 'uncategorized'}
              onPress={() => setDraftCategoryId('uncategorized')}
            />
            {categories.map((cat: Category) => (
              <FilterChip
                key={cat.id}
                label={cat.name}
                active={draftCategoryId === cat.id}
                onPress={() => setDraftCategoryId(cat.id)}
              />
            ))}
          </ChipScroller>
        </FilterSection>

        <FilterSection title="Descrição">
          <TextInput
            value={draftSearch}
            onChangeText={setDraftSearch}
            placeholder="Buscar na descrição (mín. 2 caracteres)"
            placeholderTextColor={colors.textSubtle}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
        </FilterSection>

        <View style={styles.actions}>
          <Button label="Limpar tudo" variant="ghost" onPress={handleClear} style={styles.actionBtn} />
          <Button label="Aplicar" onPress={handleApply} style={styles.actionBtn} />
        </View>
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  title: {
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    lineHeight: 20,
    marginTop: -spacing.sm,
  },
  section: {
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '700',
  },
  sectionHint: {
    color: colors.textSubtle,
    fontSize: font.xs,
    lineHeight: 16,
    marginBottom: spacing.xs,
  },
  chipScroller: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    maxWidth: 200,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  chipLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  chipLabelActive: {
    color: colors.primary,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: font.md,
    backgroundColor: colors.background,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
});
