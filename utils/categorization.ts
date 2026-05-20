import { canCategorizeTransactionType } from '@/constants/financial-transaction';
import { getCreditTransaction } from '@/services/creditTransactions';
import type { CategorizeTarget } from '@/components/CategorizeTransactionSheet';
import type { CreditTransaction, EconomicTransaction, Transaction } from '@/types';

export function accountTransactionToCategorizeTarget(
  txn: Transaction
): CategorizeTarget | null {
  if (!canCategorizeTransactionType(txn.transactionType)) return null;
  return {
    source: 'account',
    id: txn.id,
    description: txn.description,
    amount: txn.amount,
    categoryId: txn.categoryId ?? null,
  };
}

export function creditTransactionToCategorizeTarget(
  txn: CreditTransaction
): CategorizeTarget {
  return {
    source: 'credit',
    installmentGroupId: txn.installmentGroupId,
    description: txn.description,
    totalInstallments: txn.totalInstallments,
    categoryId: txn.categoryId ?? null,
  };
}

export function economicTransactionToCategorizeTarget(
  item: EconomicTransaction
): CategorizeTarget | null {
  if (!canCategorizeTransactionType(item.transactionType)) return null;

  if (item.source === 'account') {
    return {
      source: 'account',
      id: item.sourceId,
      description: item.description,
      amount: item.amount,
      categoryId: item.categoryId ?? null,
    };
  }

  const credit = getCreditTransaction(item.sourceId);
  if (!credit) return null;
  return creditTransactionToCategorizeTarget(credit);
}
