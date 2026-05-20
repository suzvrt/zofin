import { syncInvoiceReminders } from '@/services/invoice-reminders';
import { rescheduleBillReminders } from '@/services/recurring-bill-instances';

const DEFAULT_INVOICE_REMINDER_DAYS = 3;

/** Reschedule local reminders for all payable sources. */
export async function syncPayableReminders(): Promise<void> {
  await rescheduleBillReminders();
  await syncInvoiceReminders(DEFAULT_INVOICE_REMINDER_DAYS);
}
