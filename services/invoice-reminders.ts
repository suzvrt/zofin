import db from '@/database';
import {
  scheduleInvoiceDueReminder,
  cancelInvoiceDueReminder,
} from '@/notification-services/notification-service';
import { getCreditCard } from '@/services/creditCards';
import type { Invoice } from '@/types';

const DEFAULT_INVOICE_REMINDER_DAYS = 3;

/** Schedule local reminders for open/closed card invoices. */
export async function syncInvoiceReminders(
  daysBefore = DEFAULT_INVOICE_REMINDER_DAYS
): Promise<void> {
  const invoices = db.getAllSync<Invoice>(
    `SELECT * FROM invoices WHERE status IN ('open', 'closed')`
  );

  for (const invoice of invoices) {
    const card = getCreditCard(invoice.creditCardId);
    if (!card?.active) {
      await cancelInvoiceDueReminder(invoice.id);
      continue;
    }
    await scheduleInvoiceDueReminder(invoice, card, daysBefore);
  }

  const paid = db.getAllSync<{ id: number }>(
    `SELECT id FROM invoices WHERE status = 'paid'`
  );
  for (const row of paid) {
    await cancelInvoiceDueReminder(row.id);
  }
}
