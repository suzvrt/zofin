import { Platform } from 'react-native';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import {
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-notifications/build/NotificationPermissions';
import scheduleNotificationAsync from 'expo-notifications/build/scheduleNotificationAsync';
import cancelScheduledNotificationAsync from 'expo-notifications/build/cancelScheduledNotificationAsync';
import setNotificationChannelAsync from 'expo-notifications/build/setNotificationChannelAsync';
import { SchedulableTriggerInputTypes } from 'expo-notifications/build/Notifications.types';
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';

import type { Invoice } from '@/types';
import type { CreditCard } from '@/types';
import type { RecurringBillInstance, RecurringBillTemplate } from '@/types/recurring-bills';
import { isLocalNotificationsAvailable } from '@/notification-services/notification-capability';
import { getReminderTriggerDate } from '@/utils/recurrence-helpers';
import { formatCompetenceLabel } from '@/utils/billing';
import { formatCurrency } from '@/utils/format';

let handlerConfigured = false;

function configureHandler(): void {
  if (!isLocalNotificationsAvailable() || handlerConfigured) return;
  handlerConfigured = true;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export const NotificationIds = {
  billInstance: (instanceId: number) => `bill-instance-${instanceId}`,
  invoiceDue: (invoiceId: number) => `invoice-due-${invoiceId}`,
} as const;

let permissionRequested = false;

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (!isLocalNotificationsAvailable()) return false;

  configureHandler();

  if (permissionRequested) {
    const { status } = await getPermissionsAsync();
    return status === 'granted';
  }
  permissionRequested = true;

  const { status: existing } = await getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await requestPermissionsAsync();
  if (status !== 'granted') return false;

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('reminders', {
      name: 'Lembretes',
      importance: AndroidImportance.DEFAULT,
    });
  }
  return true;
}

async function scheduleAt(
  identifier: string,
  title: string,
  body: string,
  triggerDate: Date
): Promise<void> {
  if (!isLocalNotificationsAvailable()) return;

  const now = new Date();
  if (triggerDate <= now) return;

  configureHandler();

  await cancelScheduledNotificationAsync(identifier);
  await scheduleNotificationAsync({
    identifier,
    content: { title, body, sound: true },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: Platform.OS === 'android' ? 'reminders' : undefined,
    },
  });
}

export async function cancelNotification(identifier: string): Promise<void> {
  if (!isLocalNotificationsAvailable()) return;
  await cancelScheduledNotificationAsync(identifier);
}

export async function scheduleBillInstanceReminder(
  instance: RecurringBillInstance,
  template: RecurringBillTemplate
): Promise<void> {
  if (!template.remindersEnabled || !template.active) return;
  if (instance.status === 'paid') return;

  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  const trigger = getReminderTriggerDate(
    instance.dueDate,
    template.reminderDaysBefore
  );
  const id = NotificationIds.billInstance(instance.id);
  const title = `Vencimento: ${template.name}`;
  const body =
    template.reminderDaysBefore === 0
      ? `Vence hoje · ${formatCurrency(instance.amount)}`
      : `Vence em ${template.reminderDaysBefore} dia(s) · ${formatCurrency(instance.amount)}`;

  await scheduleAt(id, title, body, trigger);
}

export async function cancelBillInstanceReminder(instanceId: number): Promise<void> {
  await cancelNotification(NotificationIds.billInstance(instanceId));
}

export async function scheduleInvoiceDueReminder(
  invoice: Invoice,
  card: CreditCard,
  daysBefore: number
): Promise<void> {
  if (!card.active) return;
  if (invoice.status === 'paid') return;

  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  const trigger = getReminderTriggerDate(invoice.dueDate, daysBefore);
  const id = NotificationIds.invoiceDue(invoice.id);
  const competenceLabel = formatCompetenceLabel(invoice.competence);
  const title = `Fatura: ${card.name}`;
  const body =
    daysBefore === 0
      ? `Vencimento hoje · ${competenceLabel}`
      : `Vence em ${daysBefore} dia(s) · ${competenceLabel}`;

  await scheduleAt(id, title, body, trigger);
}

export async function cancelInvoiceDueReminder(invoiceId: number): Promise<void> {
  await cancelNotification(NotificationIds.invoiceDue(invoiceId));
}

/** Cancel reminder for any payable source. */
export async function cancelPayableReminder(
  sourceType: 'recurring_bill' | 'credit_card_invoice',
  sourceId: number
): Promise<void> {
  if (sourceType === 'recurring_bill') {
    await cancelBillInstanceReminder(sourceId);
  } else {
    await cancelInvoiceDueReminder(sourceId);
  }
}
