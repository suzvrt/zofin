import {
  getRecurringBillsDashboard,
  syncRecurringBillInstances,
} from '@/services/recurring-bill-instances';
import { syncPayableReminders } from '@/services/payable-notifications';
import { syncPayableSources } from '@/services/payables';

/** Run on app focus — generates instances and refreshes reminders. */
export async function syncRecurringBills(): Promise<void> {
  syncRecurringBillInstances();
  syncPayableSources();
  await syncPayableReminders();
}

export { getRecurringBillsDashboard };
