import type { EconomicTransaction } from '@/types';
import {
  isInvestmentTransactionType,
  type FinancialTransactionType,
} from '@/constants/financial-transaction';

/** Transações que entram em dashboards, gráficos e relatórios. */
export function filterForAnalytics<
  T extends { affectsAnalytics: boolean; transactionType?: FinancialTransactionType },
>(items: T[]): T[] {
  return items.filter(
    (item) =>
      item.affectsAnalytics &&
      (!item.transactionType || !isInvestmentTransactionType(item.transactionType))
  );
}

/** Receitas analíticas — entram em orçamento/receita, não em gastos. */
export function filterForIncomeAnalytics(
  items: EconomicTransaction[]
): EconomicTransaction[] {
  return items.filter((item) => item.transactionType === 'income');
}

/** Gastos reais para metas (exclui fatura, transferências, técnicas). */
export function filterForGoals(items: EconomicTransaction[]): EconomicTransaction[] {
  return items.filter(
    (item) =>
      item.affectsAnalytics &&
      (item.transactionType === 'expense' ||
        item.transactionType === 'credit_card_purchase')
  );
}

/** Base para categorização futura — apenas gastos econômicos reais. */
export function filterForCategories(
  items: EconomicTransaction[]
): EconomicTransaction[] {
  return filterForGoals(items);
}

export function isOutflowType(type: FinancialTransactionType): boolean {
  return (
    type === 'expense' ||
    type === 'credit_card_purchase' ||
    type === 'invoice_payment'
  );
}
