import { useCallback } from 'react';

import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  deleteAccountTransaction,
  deleteCreditPurchase,
  deleteEconomicTransaction,
  getAccountTransactionDeleteMessage,
  getCreditPurchaseDeleteMessage,
  getEconomicTransactionDeleteMessage,
} from '@/services/financial';
import type { CreditTransaction, EconomicTransaction, Transaction } from '@/types';
import { invalidateAfterTransactionWrite } from '@/services/transaction-cache-invalidation';
import { haptic } from '@/utils/haptics';

export function useTransactionDelete(onSuccess: () => void) {
  const { confirm, alert } = useConfirmDialog();

  const runDelete = useCallback(
    (action: () => void) => {
      try {
        invalidateAfterTransactionWrite();
        action();
        haptic.medium();
        onSuccess();
      } catch (e) {
        alert({
          title: 'Não foi possível excluir',
          message: e instanceof Error ? e.message : 'Tente novamente.',
          variant: 'error',
        });
      }
    },
    [alert, onSuccess]
  );

  const promptDeleteAccount = useCallback(
    (item: Transaction) => {
      confirm({
        title: 'Excluir transação',
        message: getAccountTransactionDeleteMessage(item),
        confirmLabel: 'Excluir',
        destructive: true,
        onConfirm: () => runDelete(() => deleteAccountTransaction(item.id)),
      });
    },
    [confirm, runDelete]
  );

  const promptDeleteEconomic = useCallback(
    (item: EconomicTransaction) => {
      confirm({
        title: 'Excluir transação',
        message: getEconomicTransactionDeleteMessage(item),
        confirmLabel: 'Excluir',
        destructive: true,
        onConfirm: () => runDelete(() => deleteEconomicTransaction(item.id)),
      });
    },
    [confirm, runDelete]
  );

  const promptDeleteCredit = useCallback(
    (item: CreditTransaction, title = 'Excluir compra') => {
      confirm({
        title,
        message: getCreditPurchaseDeleteMessage(item),
        confirmLabel: 'Excluir',
        destructive: true,
        onConfirm: () => runDelete(() => deleteCreditPurchase(item.id)),
      });
    },
    [confirm, runDelete]
  );

  return { promptDeleteAccount, promptDeleteEconomic, promptDeleteCredit };
}
