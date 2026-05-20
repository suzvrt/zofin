import { syncRecurringBillInstances } from '@/services/recurring-bill-instances';
import { syncPayableReminders } from '@/services/payable-notifications';
import { syncPayableSources } from '@/services/payables';

/** App startup / focus — sync bill instances, invoice status, reminders. */
export async function syncPayables(): Promise<void> {
  syncRecurringBillInstances();
  syncPayableSources();
  await syncPayableReminders();
}
