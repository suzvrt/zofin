import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { colors, font, radius, spacing } from '@/constants/theme';
import { Button } from '@/components/Button';
import { createCategory, getCategories } from '@/services/category-services';
import type { Category, CategoryIcon } from '@/types/categories';

type Props = {
  value: number | null;
  onChange: (categoryId: number | null) => void;
  label?: string;
  allowNone?: boolean;
};

export function CategoryPicker({
  value,
  onChange,
  label = 'Categoria',
  allowNone = true,
}: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const categories = useMemo(
    () => getCategories({ activeOnly: true }),
    [sheetOpen, refreshKey]
  );

  const selected = categories.find((c) => c.id === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, query]);

  function pick(cat: Category | null) {
    onChange(cat?.id ?? null);
    setSheetOpen(false);
    setQuery('');
    setNewName('');
  }

  function handleCreateCategory() {
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    try {
      const id = createCategory({ name, icon: 'label' });
      setRefreshKey((k) => k + 1);
      onChange(id);
      setSheetOpen(false);
      setNewName('');
      setQuery('');
    } catch {
      // duplicate name etc. — user can retry
    } finally {
      setCreating(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setSheetOpen(true)}
        style={styles.trigger}
        accessibilityRole="button"
      >
        {selected ? (
          <>
            <CategoryIconView icon={selected.icon} />
            <Text style={styles.triggerText} numberOfLines={1}>
              {selected.name}
            </Text>
          </>
        ) : (
          <Text style={styles.placeholder}>Selecionar categoria</Text>
        )}
        <MaterialIcons name="expand-more" size={20} color={colors.textMuted} />
      </Pressable>

      <AppBottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{label}</Text>
          <TextInput
            style={styles.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar..."
            placeholderTextColor={colors.textSubtle}
            autoCorrect={false}
          />
          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {allowNone && (
              <CategoryRow
                name="Sem categoria"
                icon="label-off"
                selected={value == null}
                onPress={() => pick(null)}
              />
            )}
            {filtered.map((cat) => (
              <CategoryRow
                key={cat.id}
                name={cat.name}
                icon={cat.icon}
                selected={value === cat.id}
                onPress={() => pick(cat)}
              />
            ))}
            {filtered.length === 0 && (
              <Text style={styles.empty}>Nenhuma categoria encontrada.</Text>
            )}
          </ScrollView>
          <View style={styles.createRow}>
            <TextInput
              style={styles.createInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="Nova categoria..."
              placeholderTextColor={colors.textSubtle}
            />
            <Button
              label="Criar"
              onPress={handleCreateCategory}
              loading={creating}
              disabled={!newName.trim()}
            />
          </View>
        </View>
      </AppBottomSheet>
    </View>
  );
}

function CategoryRow({
  name,
  icon,
  selected,
  onPress,
}: {
  name: string;
  icon: CategoryIcon | null;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, selected && styles.rowSelected]}
    >
      <CategoryIconView icon={icon} />
      <Text style={[styles.rowLabel, selected && styles.rowLabelSelected]}>{name}</Text>
      {selected && <MaterialIcons name="check" size={18} color={colors.primary} />}
    </Pressable>
  );
}

function CategoryIconView({ icon }: { icon: CategoryIcon | null }) {
  return (
    <View style={styles.iconBox}>
      <MaterialIcons
        name={icon ?? 'category'}
        size={18}
        color={colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  triggerText: {
    flex: 1,
    color: colors.text,
    fontSize: font.md,
    fontWeight: '500',
  },
  placeholder: {
    flex: 1,
    color: colors.textSubtle,
    fontSize: font.md,
  },
  sheet: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: 420,
    gap: spacing.md,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  search: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: font.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  list: { maxHeight: 300 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  rowSelected: { backgroundColor: colors.primaryMuted },
  rowLabel: { flex: 1, color: colors.text, fontSize: font.md },
  rowLabelSelected: { color: colors.primary, fontWeight: '600' },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    color: colors.textSubtle,
    fontSize: font.sm,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  createInput: {
    flex: 1,
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: font.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
