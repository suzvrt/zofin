import { getCurrentMonthSpending } from '@/services/financial';
import { addDays, startOfDay } from '@/services/forecasting/horizon';
import type { FutureTransactionOccurrence } from '@/types/forecasting';

export const DEFAULT_CRITICAL_BALANCE = 1000;

export type CriticalBalanceResult = {
  daysUntilCriticalBalance: number | null;
  message: string | null;
};

function daysBetween(from: Date, to: Date): number {
  const ms = startOfDay(to).getTime() - startOfDay(from).getTime();
  return Math.max(0, Math.round(ms / (24 * 60 * 60 * 1000)));
}

/**
 * Simula saldo dia a dia: eventos pessimistas + ritmo de gasto do mês (conservador).
 */
export function calculateDaysUntilCriticalBalance(
  currentBalance: number,
  occurrences: FutureTransactionOccurrence[],
  threshold = DEFAULT_CRITICAL_BALANCE,
  horizonDays = 90
): CriticalBalanceResult {
  const today = startOfDay(new Date());
  const pessimistic = occurrences.filter((o) => o.countsInPessimisticProjection);

  const spending = getCurrentMonthSpending();
  const dayOfMonth = today.getDate();
  const dailyBurn =
    dayOfMonth > 0 ? spending.totalExpenses / dayOfMonth : spending.totalExpenses / 30;

  const eventsByDay = new Map<string, number>();
  for (const o of pessimistic) {
    const key = o.scheduledDate.slice(0, 10);
    const delta = o.direction === 'income' ? o.amount : -o.amount;
    eventsByDay.set(key, (eventsByDay.get(key) ?? 0) + delta);
  }

  let balance = currentBalance;
  let criticalDay: number | null = null;

  for (let d = 0; d <= horizonDays; d++) {
    const date = addDays(today, d);
    const key = date.toISOString().slice(0, 10);
    balance += eventsByDay.get(key) ?? 0;
    if (d > 0 && dailyBurn > 0) {
      balance -= dailyBurn;
    }

    if (balance < threshold && criticalDay === null) {
      criticalDay = d;
      break;
    }
  }

  if (criticalDay === null) {
    return { daysUntilCriticalBalance: null, message: null };
  }

  const formatted = threshold.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });

  const message =
    criticalDay === 0
      ? `Seu saldo já está abaixo de ${formatted} no cenário conservador.`
      : `Mantendo o ritmo atual, seu saldo ficará abaixo de ${formatted} em ${criticalDay} dia${criticalDay > 1 ? 's' : ''}.`;

  return { daysUntilCriticalBalance: criticalDay, message };
}

export function calculateMonthlyRemainingMargin(
  currentBalance: number,
  committedObligationsTotal: number
): { margin: number | null; message: string | null } {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = lastDay - now.getDate() + 1;

  if (daysLeft <= 0) {
    return { margin: null, message: null };
  }

  const available = currentBalance - committedObligationsTotal;
  const margin = available;

  const formatted = margin.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  return {
    margin,
    message: `Margem restante estimada do mês: ${formatted} (após compromissos conhecidos, ${daysLeft} dias).`,
  };
}
