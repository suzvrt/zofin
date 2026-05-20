import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/Card';
import { colors, font, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import type { PayableItem } from '@/types/payables';
import { getPayableStatusLabel } from '@/utils/payable-status';
import { formatCurrency, formatFullDate } from '@/utils/format';

type PayableRowProps = {
  item: PayableItem;
  onPress: () => void;
};

export function PayableRow({ item, onPress }: PayableRowProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();
  const statusColor =
    item.status === 'paid'
      ? colors.income
      : item.status === 'overdue'
        ? colors.expense
        : colors.textMuted;

  const iconName =
    item.sourceType === 'credit_card_invoice' ? 'credit-card' : 'event-repeat';

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={animatedStyle}>
        <Card style={styles.row}>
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
        </Card>
      </Animated.View>
    </Pressable>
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
