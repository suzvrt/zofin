import React from 'react';

import { GroupedListRow } from '@/components/list/GroupedListRow';
import {
  PayableStatusIcon,
  payableAmountColor,
} from '@/components/list/PayableStatusIcon';
import type { PayableItem } from '@/types/payables';
import { getPayableStatusLabel } from '@/utils/payable-status';
import { formatCurrency, formatFullDate } from '@/utils/format';

type Props = {
  item: PayableItem;
};

export function PayableGroupedRow({ item }: Props) {
  const metaParts = [
    formatFullDate(item.dueDate),
    item.subtitle,
    getPayableStatusLabel(item.status),
    item.paymentDetail,
  ].filter(Boolean);

  return (
    <GroupedListRow
      showLeadingIcon
      interactive
      leadingIcon={<PayableStatusIcon status={item.status} />}
      title={item.title}
      meta={metaParts.join(' · ')}
      amount={formatCurrency(item.amount)}
      amountColor={payableAmountColor(item.status)}
    />
  );
}
