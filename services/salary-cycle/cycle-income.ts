import db from '@/database';
import type { AnalyticsPeriod } from '@/services/financial/analytics';

export type CycleSalaryResult = {
  amount: number;
  source: 'recorded' | 'average' | 'none';
  receivedAt: string | null;
};

/** Última receita salarial confirmada no ciclo (conservador — sem receitas futuras). */
export function getLastSalaryInCycle(
  period: AnalyticsPeriod,
  fallbackAverage: number | null
): CycleSalaryResult {
  const row = db.getFirstSync<{ amount: number; createdAt: string }>(
    `SELECT amount, createdAt FROM transactions
     WHERE transactionType = 'income'
       AND incomeType = 'salary'
       AND affectsAnalytics = 1
       AND date(createdAt) >= date(?)
       AND date(createdAt) <= date(?)
     ORDER BY createdAt DESC
     LIMIT 1`,
    [period.start, period.end]
  );

  if (row) {
    return {
      amount: row.amount,
      source: 'recorded',
      receivedAt: row.createdAt,
    };
  }

  if (fallbackAverage != null && fallbackAverage > 0) {
    return {
      amount: fallbackAverage,
      source: 'average',
      receivedAt: null,
    };
  }

  return { amount: 0, source: 'none', receivedAt: null };
}
