import React from 'react';
import { MaterialIcons } from '@expo/vector-icons';

import { LEADING_ICON_SIZE } from '@/components/list/grouped-list-styles';
import { colors } from '@/constants/theme';
import type { PayableStatus } from '@/types/payables';

export function PayableStatusIcon({ status }: { status: PayableStatus }) {
  const paid = status === 'paid';
  const overdue = status === 'overdue';

  return (
    <MaterialIcons
      name={paid ? 'check-circle' : overdue ? 'error-outline' : 'radio-button-unchecked'}
      size={LEADING_ICON_SIZE}
      color={paid ? colors.income : overdue ? colors.expense : colors.textSubtle}
    />
  );
}

export function payableAmountColor(status: PayableStatus): string | undefined {
  if (status === 'paid') return colors.textMuted;
  if (status === 'overdue') return colors.expense;
  return undefined;
}
