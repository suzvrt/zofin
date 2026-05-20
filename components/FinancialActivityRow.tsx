import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/Card';
import {
  TRANSACTION_TYPE_LABELS,
  type FinancialTransactionType,
} from '@/constants/financial-transaction';
import { colors, font, spacing } from '@/constants/theme';
import { getCategoryMap } from '@/services/category-services';
import type { EconomicTransaction, Transaction } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

function isIncomeLike(
  transactionType: FinancialTransactionType,
  balanceType?: 'income' | 'expense'
): boolean {
  if (transactionType === 'income') return true;
  if (transactionType === 'invoice_payment') return false;
  if (transactionType === 'credit_card_purchase') return false;
  return balanceType === 'income';
}

type RowProps = {
  onPress?: () => void;
  onLongPress?: () => void;
} & (
  | { variant: 'account'; item: Transaction }
  | { variant: 'economic'; item: EconomicTransaction }
);

export function FinancialActivityRow(props: RowProps) {
  const categoryMap = getCategoryMap();
  const transactionType =
    props.variant === 'account' ? props.item.transactionType : props.item.transactionType;
  const balanceType = props.variant === 'account' ? props.item.type : undefined;
  const isIncome = isIncomeLike(transactionType, balanceType);
  const isAnalyticsExcluded =
    props.variant === 'account'
      ? !props.item.affectsAnalytics
      : !props.item.affectsAnalytics;

  const description = props.item.description;
  const amount = props.item.amount;
  const date =
    props.variant === 'account' ? props.item.createdAt : props.item.date;

  const categoryId =
    props.variant === 'account'
      ? props.item.categoryId
      : props.item.categoryId;
  const categoryName =
    props.variant === 'account'
      ? props.item.categoryName ??
        (categoryId != null ? categoryMap.get(categoryId)?.name : undefined)
      : categoryId != null
        ? categoryMap.get(categoryId)?.name
        : undefined;

  const metaParts: string[] = [];
  if (categoryName) metaParts.push(categoryName);
  if (props.variant === 'account' && props.item.accountName) {
    metaParts.push(props.item.accountName);
  }
  if (props.variant === 'economic' && props.item.accountName) {
    metaParts.push(props.item.accountName);
  }
  if (transactionType === 'credit_card_purchase') {
    metaParts.push('Cartão');
  }
  metaParts.push(formatDate(date));

  const typeLabel = TRANSACTION_TYPE_LABELS[transactionType];
  const showUncategorized =
    props.onPress != null &&
    (transactionType === 'expense' || transactionType === 'credit_card_purchase') &&
    !categoryName;

  const content = (
    <>
      <View
        style={[
          styles.txIcon,
          {
            backgroundColor:
              transactionType === 'transfer'
                ? colors.primaryMuted
                : isIncome
                  ? `${colors.income}22`
                  : `${colors.expense}22`,
          },
        ]}
      >
        <MaterialIcons
          name={
            transactionType === 'transfer'
              ? 'swap-horiz'
              : transactionType === 'invoice_payment'
                ? 'credit-card'
                : transactionType === 'credit_card_purchase'
                  ? 'shopping-bag'
                  : isIncome
                    ? 'arrow-downward'
                    : 'arrow-upward'
          }
          size={18}
          color={
            transactionType === 'transfer'
              ? colors.primary
              : isIncome
                ? colors.income
                : colors.expense
          }
        />
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txDesc} numberOfLines={1}>
          {description}
        </Text>
        <Text style={styles.txMeta} numberOfLines={1}>
          {metaParts.join(' · ')}
        </Text>
        {showUncategorized ? (
          <Text style={styles.uncategorized} numberOfLines={1}>
            Sem categoria · toque para definir
          </Text>
        ) : null}
        {(transactionType !== 'expense' && transactionType !== 'income') ||
        isAnalyticsExcluded ? (
          <Text style={styles.txTag} numberOfLines={1}>
            {typeLabel}
            {isAnalyticsExcluded ? ' · não entra em gastos' : ''}
          </Text>
        ) : null}
      </View>
      <Text
        style={[
          styles.txAmount,
          { color: isIncome ? colors.income : colors.expense },
        ]}
      >
        {isIncome ? '+' : '-'} {formatCurrency(amount)}
      </Text>
    </>
  );

  if (props.onPress || props.onLongPress) {
    return (
      <Pressable
        onPress={props.onPress}
        onLongPress={props.onLongPress}
        accessibilityRole="button"
        accessibilityHint={
          props.onLongPress ? 'Mantenha pressionado para excluir' : undefined
        }
      >
        <Card style={styles.txRow}>{content}</Card>
      </Pressable>
    );
  }

  return <Card style={styles.txRow}>{content}</Card>;
}

const styles = StyleSheet.create({
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: { flex: 1, gap: 2 },
  txDesc: { color: colors.text, fontSize: font.md, fontWeight: '500' },
  txMeta: { color: colors.textMuted, fontSize: font.sm },
  txTag: { color: colors.textSubtle, fontSize: font.sm },
  uncategorized: { color: colors.primary, fontSize: font.sm, opacity: 0.85 },
  txAmount: { fontSize: font.md, fontWeight: '600' },
});
