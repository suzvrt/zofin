import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import { PressableCard } from '@/components/PressableCard';
import {
  TRANSACTION_TYPE_LABELS,
  type FinancialTransactionType,
} from '@/constants/financial-transaction';
import { INCOME_TYPE_LABELS, type IncomeType } from '@/constants/income-type';
import { colors, font, spacing } from '@/constants/theme';
import type { EconomicTransaction, Transaction } from '@/types';
import { isFutureEconomicTransaction } from '@/services/financial/ledger-timing';
import { formatCurrency, formatDate } from '@/utils/format';

function isIncomeLike(
  transactionType: FinancialTransactionType,
  balanceType?: 'income' | 'expense'
): boolean {
  if (transactionType === 'income') return true;
  if (transactionType === 'invoice_payment') return false;
  if (transactionType === 'credit_card_purchase') return false;
  if (transactionType === 'transfer') return balanceType === 'income';
  return balanceType === 'income';
}

type RowProps = {
  onPress?: () => void;
  onLongPress?: () => void;
  /** Quando false, omite a data da linha de meta (lista já tem separador por dia). */
  showDateInMeta?: boolean;
} & (
  | { variant: 'account'; item: Transaction }
  | { variant: 'economic'; item: EconomicTransaction }
);

export function FinancialActivityRow(props: RowProps) {
  const transactionType =
    props.variant === 'account' ? props.item.transactionType : props.item.transactionType;
  const balanceType =
    props.variant === 'account'
      ? props.item.type
      : props.item.balanceDirection;
  const isIncome = isIncomeLike(transactionType, balanceType);
  const isTransfer = transactionType === 'transfer';
  const isAnalyticsExcluded =
    props.variant === 'account'
      ? !props.item.affectsAnalytics
      : !props.item.affectsAnalytics;

  const description = props.item.description;
  const amount = props.item.amount;
  const date =
    props.variant === 'account' ? props.item.createdAt : props.item.date;

  const categoryName = props.item.categoryName;

  const incomeType: IncomeType | null | undefined =
    props.variant === 'account'
      ? props.item.incomeType
      : props.item.incomeType;

  const investmentName =
    props.variant === 'account' ? props.item.investmentName : undefined;

  const metaParts: string[] = [];
  if (transactionType === 'income' && incomeType) {
    metaParts.push(INCOME_TYPE_LABELS[incomeType]);
  }
  if (investmentName) metaParts.push(investmentName);
  if (categoryName) metaParts.push(categoryName);
  if (props.variant === 'account' && props.item.accountName) {
    metaParts.push(props.item.accountName);
  }
  if (props.variant === 'economic' && props.item.accountName) {
    metaParts.push(props.item.accountName);
  }
  if (transactionType === 'credit_card_purchase') {
    metaParts.push('Cartão');
    if (
      props.variant === 'economic' &&
      props.item.installmentNumber != null &&
      props.item.totalInstallments != null &&
      props.item.totalInstallments > 1
    ) {
      metaParts.push(
        `${props.item.installmentNumber}/${props.item.totalInstallments}`
      );
    }
  }
  if (props.showDateInMeta !== false) {
    metaParts.push(formatDate(date));
  }

  const typeLabel = TRANSACTION_TYPE_LABELS[transactionType];
  const isFutureLedger =
    props.variant === 'economic' && isFutureEconomicTransaction(props.item);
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
            backgroundColor: isIncome
              ? `${colors.income}22`
              : `${colors.expense}22`,
          },
        ]}
      >
        <MaterialIcons
          name={
            isTransfer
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
          color={isIncome ? colors.income : colors.expense}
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
        {isFutureLedger ? (
          <Text style={styles.txTag} numberOfLines={1}>
            Lançamento futuro · ainda não no extrato
          </Text>
        ) : (transactionType !== 'expense' && transactionType !== 'income') ||
          isAnalyticsExcluded ? (
          <Text style={styles.txTag} numberOfLines={1}>
            {typeLabel}
            {isAnalyticsExcluded ? ' · não entra em gastos' : ''}
          </Text>
        ) : transactionType === 'income' ? (
          <Text style={styles.txTag} numberOfLines={1}>
            Receita · não entra em metas de gasto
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
      <PressableCard
        onPress={props.onPress}
        onLongPress={props.onLongPress}
        accessibilityRole="button"
        accessibilityHint={
          props.onLongPress ? 'Mantenha pressionado para excluir' : undefined
        }
      >
        <SurfaceCard style={[styles.txRow, isFutureLedger && styles.txRowFuture]}>
          {content}
        </SurfaceCard>
      </PressableCard>
    );
  }

  return (
    <SurfaceCard style={[styles.txRow, isFutureLedger && styles.txRowFuture]}>
      {content}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  txRowFuture: {
    opacity: 0.88,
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
