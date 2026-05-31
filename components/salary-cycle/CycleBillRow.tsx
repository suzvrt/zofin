import React from 'react';

import { GroupedListRow } from '@/components/list/GroupedListRow';
import {
  PayableStatusIcon,
  payableAmountColor,
} from '@/components/list/PayableStatusIcon';
import type { PayableItem } from '@/types/payables';
import { formatCurrency, formatDate } from '@/utils/format';

type Props = {
  item: PayableItem;
  interactive?: boolean;
};

export function CycleBillRow({ item, interactive = true }: Props) {
  const meta = [
    formatDate(item.dueDate),
    item.subtitle ? item.subtitle : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <GroupedListRow
      showLeadingIcon
      interactive={interactive}
      leadingIcon={<PayableStatusIcon status={item.status} />}
      title={item.title}
      meta={meta}
      amount={formatCurrency(item.amount)}
      amountColor={payableAmountColor(item.status)}
    />
  );
}
