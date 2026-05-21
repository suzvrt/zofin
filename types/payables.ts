/** Unified view for recurring bills and credit card invoices — not a DB entity. */

export type PayableSourceType = 'recurring_bill' | 'credit_card_invoice';

export type PayableStatus = 'pending' | 'overdue' | 'paid';

export type PayableItem = {
  /** Stable key: `{sourceType}:{sourceId}` */
  id: string;
  sourceId: number;
  sourceType: PayableSourceType;
  title: string;
  subtitle?: string;
  amount: number;
  dueDate: string;
  status: PayableStatus;
  accountId?: number | null;
  /** Ex.: "Pago via Cartão XP" */
  paymentDetail?: string | null;
};

export type PayablesDashboard = {
  upcoming: PayableItem[];
  overdue: PayableItem[];
  recentlyPaid: PayableItem[];
  pendingCount: number;
};
