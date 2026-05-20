import { useCallback } from 'react';

import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  getPayableUndoPaymentMessage,
  undoPayablePayment,
} from '@/services/payables';
import type { PayableItem } from '@/types/payables';
import { haptic } from '@/utils/haptics';

export function useUndoPayablePayment(onSuccess: () => void) {
  const { confirm, alert } = useConfirmDialog();

  const promptUndoPayment = useCallback(
    (payable: PayableItem, onDone?: () => void) => {
      if (payable.status !== 'paid') {
        alert({
          title: 'Pagamento não encontrado',
          message: 'Este item ainda não foi pago.',
          variant: 'error',
        });
        return;
      }

      confirm({
        title: 'Desfazer pagamento',
        message: getPayableUndoPaymentMessage(payable),
        confirmLabel: 'Desfazer',
        destructive: true,
        onConfirm: () => {
          try {
            undoPayablePayment(payable.sourceType, payable.sourceId);
            haptic.medium();
            onDone?.();
            onSuccess();
          } catch (e) {
            alert({
              title: 'Não foi possível desfazer',
              message: e instanceof Error ? e.message : 'Tente novamente.',
              variant: 'error',
            });
          }
        },
      });
    },
    [confirm, alert, onSuccess]
  );

  return { promptUndoPayment };
}
