import { useCallback } from 'react';

import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  deletePayableInstance,
  getPayableDeleteInstanceMessage,
} from '@/services/payables';
import type { PayableItem } from '@/types/payables';
import { haptic } from '@/utils/haptics';

export function useDeletePayableInstance(onSuccess: () => void) {
  const { confirm, alert } = useConfirmDialog();

  const promptDeleteInstance = useCallback(
    (payable: PayableItem, onDone?: () => void) => {
      if (payable.sourceType !== 'recurring_bill') {
        alert({
          title: 'Não disponível',
          message: 'Apenas competências de contas recorrentes podem ser excluídas.',
          variant: 'error',
        });
        return;
      }

      if (payable.status === 'paid') {
        alert({
          title: 'Competência paga',
          message: 'Use "Desfazer pagamento" para reverter um pagamento já registrado.',
          variant: 'error',
        });
        return;
      }

      confirm({
        title: 'Excluir competência',
        message: getPayableDeleteInstanceMessage(payable),
        confirmLabel: 'Excluir',
        destructive: true,
        onConfirm: () => {
          try {
            deletePayableInstance(payable.sourceType, payable.sourceId);
            haptic.medium();
            onDone?.();
            onSuccess();
          } catch (e) {
            alert({
              title: 'Não foi possível excluir',
              message: e instanceof Error ? e.message : 'Tente novamente.',
              variant: 'error',
            });
          }
        },
      });
    },
    [confirm, alert, onSuccess]
  );

  return { promptDeleteInstance };
}
