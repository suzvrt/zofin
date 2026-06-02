import React from 'react';
import { StyleSheet, View } from 'react-native';

import { FinancialActivityRow } from '@/components/FinancialActivityRow';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListSwipeRow } from '@/components/list/GroupedListSwipeRow';
import {
  ListSwipeActionsRow,
  ListSwipeDeleteAction,
  ListSwipePrimaryAction,
} from '@/components/list/list-swipe-actions';
import { TransactionDateSeparator } from '@/components/TransactionDateSeparator';
import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { spacing } from '@/constants/theme';
import type { EconomicTransaction } from '@/types';
import { economicTransactionToCategorizeTarget } from '@/utils/categorization';

type Props = {
  label: string;
  transactions: EconomicTransaction[];
  lineColor: string;
  /** Primeiro grupo após o cabeçalho da lista. */
  first?: boolean;
  onPress: (tx: EconomicTransaction) => void;
  onDelete: (tx: EconomicTransaction) => void;
  onCategorize: (tx: EconomicTransaction) => void;
};

/** Um dia: separador de data + card agrupado com swipe por linha. */
export function TransactionDateGroupSection({
  label,
  transactions,
  lineColor,
  first,
  onPress,
  onDelete,
  onCategorize,
}: Props) {
  return (
    <View style={styles.group}>
      <TransactionDateSeparator label={label} lineColor={lineColor} first={first} />
      <GroupedListCard>
        {transactions.map((tx, index) => {
          const target = economicTransactionToCategorizeTarget(tx);
          const canCategorize =
            target != null && canCategorizeTransactionType(tx.transactionType);
          const interactive = canCategorize || tx.source === 'account';

          return (
            <GroupedListSwipeRow
              key={tx.id}
              isFirst={index === 0}
              onPress={() => onPress(tx)}
              accessibilityHint={
                canCategorize
                  ? 'Arraste para excluir ou categorizar'
                  : 'Arraste para excluir'
              }
              renderRightActions={() =>
                canCategorize ? (
                  <ListSwipeActionsRow>
                    <ListSwipeDeleteAction onPress={() => onDelete(tx)} />
                    <ListSwipePrimaryAction
                      icon="label-outline"
                      label="Categoria"
                      onPress={() => onCategorize(tx)}
                    />
                  </ListSwipeActionsRow>
                ) : (
                  <ListSwipeDeleteAction onPress={() => onDelete(tx)} />
                )
              }
            >
              <FinancialActivityRow
                layout="grouped"
                variant="economic"
                item={tx}
                showDateInMeta={false}
                showLeadingIcon
                interactive={interactive}
              />
            </GroupedListSwipeRow>
          );
        })}
      </GroupedListCard>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
});
