export type Account = {
  id: number;
  name: string;
  initialBalance: number;
  currentBalance: number;
  createdAt: string;
};

export type TransactionType = 'income' | 'expense';

export type Transaction = {
  id: number;
  accountId: number;
  accountName?: string;
  type: TransactionType;
  amount: number;
  description: string;
  createdAt: string;
};

export type CreditCard = {
  id: number;
  name: string;
  brand: string | null;
  creditLimit: number;
  accountId: number;
  accountName?: string;
  closingDay: number;
  dueDay: number;
  color: string | null;
  active: boolean;
  createdAt: string;
  usedLimit?: number;
};

export type InvoiceStatus = 'open' | 'closed' | 'paid';

export type Invoice = {
  id: number;
  creditCardId: number;
  competence: string;
  status: InvoiceStatus;
  dueDate: string;
  paidAt: string | null;
  paymentTransactionId: number | null;
  createdAt: string;
  totalAmount?: number;
  displayStatus?: InvoiceStatus;
};

export type {
  Investment,
  InvestmentDashboard,
  InvestmentSnapshot,
  InvestmentType,
  FixedIncomeSubtype,
  RateType,
} from '@/types/investments';

export type CreditTransaction = {
  id: number;
  creditCardId: number;
  invoiceId: number;
  description: string;
  amount: number;
  purchaseDate: string;
  installmentGroupId: string;
  installmentNumber: number;
  totalInstallments: number;
  notes: string | null;
  createdAt: string;
  competence?: string;
};
