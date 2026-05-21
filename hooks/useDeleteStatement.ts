import { useCallback } from 'react';

import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  deleteStatement,
  getStatementDeleteMessage,
  getStatementDeletePreview,
} from '@/services/statements';

export function useDeleteStatement(onDeleted: () => void) {
  const { confirm, alert } = useConfirmDialog();

  const promptDeleteStatement = useCallback(
    (invoiceId: number) => {
      const preview = getStatementDeletePreview(invoiceId);

      if (!preview.canDelete) {
        alert({
          title: 'Não é possível excluir',
          message: preview.blockReason ?? 'Esta fatura não pode ser removida.',
          variant: 'error',
        });
        return;
      }

      confirm({
        title: 'Excluir fatura',
        message: getStatementDeleteMessage(preview),
        confirmLabel: 'Excluir',
        cancelLabel: 'Cancelar',
        destructive: true,
        onConfirm: () => {
          try {
            deleteStatement(invoiceId);
            onDeleted();
          } catch (e) {
            alert({
              title: 'Erro',
              message: e instanceof Error ? e.message : 'Não foi possível excluir a fatura.',
              variant: 'error',
            });
          }
        },
      });
    },
    [confirm, alert, onDeleted]
  );

  return { promptDeleteStatement, getStatementDeletePreview };
}
