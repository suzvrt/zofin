import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import { PressableCard } from '@/components/PressableCard';
import { colors, font, spacing } from '@/constants/theme';
import type { PayableItem } from '@/types/payables';
import { getPayableStatusLabel } from '@/utils/payable-status';
import { formatCurrency, formatFullDate } from '@/utils/format';

type PayableRowProps = {
  item: PayableItem;
  onPress: () => void;
};

export function PayableRow({ item, onPress }: PayableRowProps) {
  const statusColor =
    item.status === 'paid'
      ? colors.income
      : item.status === 'overdue'
        ? colors.expense
        : colors.textMuted;

  const iconName =
    item.sourceType === 'credit_card_invoice' ? 'credit-card' : 'event-repeat';

  return (
    <PressableCard onPress={onPress}>
        <SurfaceCard style={styles.row}>
          <View style={[styles.iconWrap, { backgroundColor: `${statusColor}18` }]}>
            <MaterialIcons name={iconName} size={16} color={statusColor} />
          </View>
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {formatFullDate(item.dueDate)}
              {item.subtitle ? ` · ${item.subtitle}` : ''}
              {' · '}
              {getPayableStatusLabel(item.status)}
              {item.paymentDetail ? ` · ${item.paymentDetail}` : ''}
            </Text>
          </View>
          <Text
            style={[
              styles.amount,
              item.status === 'paid' && { color: colors.textMuted },
            ]}
          >
            {formatCurrency(item.amount)}
          </Text>
        </SurfaceCard>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  meta: { color: colors.textMuted, fontSize: font.sm },
  amount: { color: colors.text, fontSize: font.md, fontWeight: '600' },
});
