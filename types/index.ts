export type Account = {
  id: number;
  name: string;
  initialBalance: number;
  currentBalance: number; // calculated: initialBalance + incomes - expenses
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
