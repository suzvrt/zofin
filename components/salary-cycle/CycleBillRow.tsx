import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, spacing } from '@/constants/theme';
import type { PayableItem } from '@/types/payables';
import { formatCurrency, formatDate } from '@/utils/format';

type Props = {
  item: PayableItem;
  onPress?: () => void;
};

export function CycleBillRow({ item, onPress }: Props) {
  const paid = item.status === 'paid';
  const overdue = item.status === 'overdue';

  const content = (
    <View style={styles.row}>
      <MaterialIcons
        name={paid ? 'check-circle' : overdue ? 'error-outline' : 'radio-button-unchecked'}
        size={18}
        color={paid ? colors.income : overdue ? colors.expense : colors.textSubtle}
      />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatDate(item.dueDate)}
          {item.subtitle ? ` · ${item.subtitle}` : ''}
        </Text>
      </View>
      <Text
        style={[
          styles.amount,
          paid && styles.amountPaid,
          overdue && !paid && styles.amountOverdue,
        ]}
      >
        {formatCurrency(item.amount)}
      </Text>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
  },
  pressed: { opacity: 0.85 },
  info: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  meta: { color: colors.textMuted, fontSize: font.sm },
  amount: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  amountPaid: { color: colors.textMuted },
  amountOverdue: { color: colors.expense },
});
