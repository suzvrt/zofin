export type RecurringBillType = 'fixed' | 'variable';

export type RecurrenceType = 'monthly' | 'yearly' | 'none';

import type { PaymentSettlementType } from '@/constants/payment-settlement';

export type RecurringBillInstanceStatus = 'pending' | 'paid' | 'overdue';

export type RecurringBillTemplate = {
  id: number;
  name: string;
  description: string | null;
  billType: RecurringBillType;
  defaultAmount: number | null;
  recurrence: RecurrenceType;
  dueDay: number;
  accountId: number | null;
  accountName?: string;
  defaultCategoryId: number | null;
  defaultCategoryName?: string;
  remindersEnabled: boolean;
  reminderDaysBefore: number;
  active: boolean;
  createdAt: string;
};

export type RecurringBillTemplateInput = {
  name: string;
  description?: string | null;
  billType: RecurringBillType;
  defaultAmount?: number | null;
  recurrence: RecurrenceType;
  dueDay: number;
  accountId?: number | null;
  defaultCategoryId?: number | null;
  remindersEnabled?: boolean;
  reminderDaysBefore?: number;
  active?: boolean;
};

export type RecurringBillInstance = {
  id: number;
  templateId: number;
  templateName?: string;
  billType?: RecurringBillType;
  competence: string;
  amount: number;
  dueDate: string;
  status: RecurringBillInstanceStatus;
  paidAt: string | null;
  notes: string | null;
  transactionId: number | null;
  paymentSettlementType?: PaymentSettlementType | null;
  creditCardId?: number | null;
  creditCardName?: string | null;
  installmentGroupId?: string | null;
  accountId?: number | null;
  createdAt: string;
  displayStatus?: RecurringBillInstanceStatus;
};

export type PayRecurringBillOptions = {
  settlementType?: PaymentSettlementType;
  accountId?: number;
  creditCardId?: number;
  purchaseDate?: string;
  installments?: number;
};

export type RecurringBillsDashboard = {
  upcoming: RecurringBillInstance[];
  overdue: RecurringBillInstance[];
  recentlyPaid: RecurringBillInstance[];
};
