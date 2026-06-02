import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import {
  AppConfirmDialog,
  type ConfirmDialogIcon,
} from '@/components/AppConfirmDialog';

type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Ícone do diálogo. Padrão: `danger` se `destructive`, senão `info`. */
  icon?: ConfirmDialogIcon;
  destructive?: boolean;
  onConfirm: () => void;
};

type AlertRequest = {
  title: string;
  message: string;
  variant: 'success' | 'error' | 'info';
  confirmLabel?: string;
  onDismiss?: () => void;
};

type ConfirmDialogContextValue = {
  confirm: (request: ConfirmRequest) => void;
  alert: (request: AlertRequest) => void;
};

const ConfirmDialogContext = createContext<ConfirmDialogContextValue | null>(null);

type DialogState =
  | { kind: 'closed' }
  | ({
      kind: 'confirm';
      icon: ConfirmDialogIcon;
      alertMode: false;
    } & ConfirmRequest)
  | ({
      kind: 'alert';
      icon: ConfirmDialogIcon;
      alertMode: true;
      onConfirm: () => void;
    } & Omit<AlertRequest, 'variant' | 'onDismiss'> & { onDismiss?: () => void });

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<DialogState>({ kind: 'closed' });

  const close = useCallback(() => {
    setDialog({ kind: 'closed' });
  }, []);

  const confirm = useCallback((request: ConfirmRequest) => {
    const icon =
      request.icon ?? (request.destructive ? 'danger' : 'info');
    setDialog({
      kind: 'confirm',
      icon,
      alertMode: false,
      ...request,
    });
  }, []);

  const alert = useCallback((request: AlertRequest) => {
    setDialog({
      kind: 'alert',
      icon:
        request.variant === 'success'
          ? 'success'
          : request.variant === 'info'
            ? 'info'
            : 'error',
      alertMode: true,
      title: request.title,
      message: request.message,
      confirmLabel: request.confirmLabel ?? 'OK',
      onConfirm: () => {
        close();
        request.onDismiss?.();
      },
      onDismiss: request.onDismiss,
    });
  }, [close]);

  const handleConfirm = useCallback(() => {
    if (dialog.kind === 'confirm') {
      const { onConfirm } = dialog;
      close();
      onConfirm();
    } else if (dialog.kind === 'alert') {
      dialog.onConfirm();
    }
  }, [dialog, close]);

  const handleCancel = useCallback(() => {
    if (dialog.kind === 'alert') {
      dialog.onConfirm();
      return;
    }
    close();
  }, [dialog, close]);

  const value = useMemo(() => ({ confirm, alert }), [confirm, alert]);

  const visible = dialog.kind !== 'closed';

  return (
    <ConfirmDialogContext.Provider value={value}>
      {children}
      <AppConfirmDialog
        visible={visible}
        title={visible ? dialog.title : ''}
        message={visible ? dialog.message : ''}
        icon={visible ? dialog.icon : 'danger'}
        confirmLabel={
          visible
            ? dialog.kind === 'confirm'
              ? dialog.confirmLabel ?? 'Confirmar'
              : dialog.confirmLabel
            : undefined
        }
        cancelLabel={
          dialog.kind === 'confirm' ? (dialog.cancelLabel ?? 'Cancelar') : undefined
        }
        destructive={dialog.kind === 'confirm' ? dialog.destructive : false}
        alertMode={visible ? dialog.alertMode : false}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirmDialog(): ConfirmDialogContextValue {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) {
    throw new Error('useConfirmDialog deve ser usado dentro de ConfirmDialogProvider.');
  }
  return ctx;
}
