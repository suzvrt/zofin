import type { InvoiceStatus } from '@/types';
import type { RecurringBillInstanceStatus } from '@/types/recurring-bills';
import type { PayableStatus } from '@/types/payables';

export function payableItemId(
  sourceType: 'recurring_bill' | 'credit_card_invoice',
  sourceId: number
): string {
  return `${sourceType}:${sourceId}`;
}

export function parsePayableItemId(id: string): {
  sourceType: 'recurring_bill' | 'credit_card_invoice';
  sourceId: number;
} {
  const [sourceType, rawId] = id.split(':');
  if (
    (sourceType !== 'recurring_bill' && sourceType !== 'credit_card_invoice') ||
    !rawId
  ) {
    throw new Error('Item pagável inválido.');
  }
  return { sourceType, sourceId: Number(rawId) };
}

export function isPastDue(dueDateIso: string, reference = new Date()): boolean {
  const due = new Date(dueDateIso);
  due.setHours(0, 0, 0, 0);
  const today = new Date(reference);
  today.setHours(0, 0, 0, 0);
  return due < today;
}

export function compareDueDates(a: string, b: string): number {
  return new Date(a).getTime() - new Date(b).getTime();
}

export function billInstanceToPayableStatus(
  stored: RecurringBillInstanceStatus,
  dueDate: string
): PayableStatus {
  if (stored === 'paid') return 'paid';
  if (stored === 'overdue') return 'overdue';
  if (stored === 'pending' && isPastDue(dueDate)) return 'overdue';
  return 'pending';
}

export function invoiceToPayableStatus(
  stored: InvoiceStatus,
  dueDate: string
): PayableStatus {
  if (stored === 'paid') return 'paid';
  if (isPastDue(dueDate)) return 'overdue';
  return 'pending';
}

export function getPayableStatusLabel(status: PayableStatus): string {
  const labels: Record<PayableStatus, string> = {
    pending: 'Pendente',
    overdue: 'Vencida',
    paid: 'Paga',
  };
  return labels[status];
}
