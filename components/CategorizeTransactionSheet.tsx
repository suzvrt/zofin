import React, { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { updateInstallmentGroupCategory } from '@/services/creditTransactions';
import { updateTransactionCategory } from '@/services/transactions';
import { formatCurrency } from '@/utils/format';

export type CategorizeTarget =
  | {
      source: 'account';
      id: number;
      description: string;
      amount: number;
      categoryId: number | null;
    }
  | {
      source: 'credit';
      installmentGroupId: string;
      description: string;
      totalInstallments: number;
      categoryId: number | null;
    };

type Props = {
  visible: boolean;
  target: CategorizeTarget | null;
  onClose: () => void;
  onSaved: () => void;
};

export function CategorizeTransactionSheet({
  visible,
  target,
  onClose,
  onSaved,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (target) setCategoryId(target.categoryId);
  }, [target]);

  function handleClose() {
    Keyboard.dismiss();
    onClose();
  }

  function handleSave() {
    if (!target) return;
    setLoading(true);
    try {
      if (target.source === 'account') {
        updateTransactionCategory(target.id, categoryId);
      } else {
        updateInstallmentGroupCategory(target.installmentGroupId, categoryId);
      }
      Keyboard.dismiss();
      onSaved();
      onClose();
    } finally {
      setLoading(false);
    }
  }

  if (!target) return null;

  const subtitle =
    target.source === 'credit' && target.totalInstallments > 1
      ? `A categoria vale para todas as ${target.totalInstallments} parcelas.`
      : undefined;

  return (
    <AppBottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.content}>
        <Text style={styles.title}>Categorizar</Text>
        <Text style={styles.description} numberOfLines={2}>
          {target.description}
        </Text>
        {target.source === 'account' && (
          <Text style={styles.amount}>{formatCurrency(target.amount)}</Text>
        )}
        {subtitle && <Text style={styles.hint}>{subtitle}</Text>}

        <CategoryPicker value={categoryId} onChange={setCategoryId} />

        <View style={styles.actions}>
          <Button label="Cancelar" variant="ghost" onPress={handleClose} style={styles.flex1} />
          <Button
            label="Salvar"
            onPress={handleSave}
            loading={loading}
            style={styles.flex1}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  title: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  description: { color: c.text, fontSize: font.md, fontWeight: '500' },
  amount: { color: c.expense, fontSize: font.lg, fontWeight: '600' },
  hint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
});
}

