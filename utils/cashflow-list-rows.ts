import type { CashFlowEvent, FutureTransactionOccurrence } from '@/types/forecasting';

export type CashFlowListRow =
  | {
      kind: 'occurrence-group';
      id: string;
      title: string;
      items: FutureTransactionOccurrence[];
    }
  | {
      kind: 'timeline-group';
      id: string;
      title: string;
      items: CashFlowEvent[];
    }
  | { kind: 'load-more'; id: string; target: 'occurrences' | 'timeline'; batchSize: number };

export type BuildCashFlowListRowsInput = {
  expenseOccurrences: FutureTransactionOccurrence[];
  incomeOccurrences: FutureTransactionOccurrence[];
  timeline: CashFlowEvent[];
  occurrenceLimit: number;
  timelineLimit: number;
  occurrenceMoreBatch?: number;
  timelineMoreBatch?: number;
};

export function buildCashFlowListRows(input: BuildCashFlowListRowsInput): CashFlowListRow[] {
  const rows: CashFlowListRow[] = [];
  const {
    expenseOccurrences,
    incomeOccurrences,
    timeline,
    occurrenceLimit,
    timelineLimit,
    occurrenceMoreBatch,
    timelineMoreBatch,
  } = input;

  let occurrenceBudget = occurrenceLimit;
  const visibleExpenses = expenseOccurrences.slice(0, occurrenceBudget);
  occurrenceBudget -= visibleExpenses.length;
  const visibleIncome = incomeOccurrences.slice(0, occurrenceBudget);
  const visibleTimeline = timeline.slice(0, timelineLimit);

  const occurrenceShown = visibleExpenses.length + visibleIncome.length;
  const occurrenceTotal = expenseOccurrences.length + incomeOccurrences.length;
  const hasMoreOccurrences = occurrenceShown < occurrenceTotal;
  const hasMoreTimeline = timeline.length > visibleTimeline.length;

  if (visibleExpenses.length > 0) {
    rows.push({
      kind: 'occurrence-group',
      id: 'section-expense',
      title: 'Obrigações futuras',
      items: visibleExpenses,
    });
  }

  if (visibleIncome.length > 0) {
    rows.push({
      kind: 'occurrence-group',
      id: 'section-income',
      title: 'Receitas futuras',
      items: visibleIncome,
    });
  }

  if (hasMoreOccurrences && occurrenceMoreBatch != null && occurrenceMoreBatch > 0) {
    rows.push({
      kind: 'load-more',
      id: 'load-more-occurrences',
      target: 'occurrences',
      batchSize: occurrenceMoreBatch,
    });
  }

  if (visibleTimeline.length > 0) {
    rows.push({
      kind: 'timeline-group',
      id: 'section-timeline',
      title: 'Linha do tempo (pessimista)',
      items: visibleTimeline,
    });
  }

  if (hasMoreTimeline && timelineMoreBatch != null && timelineMoreBatch > 0) {
    rows.push({
      kind: 'load-more',
      id: 'load-more-timeline',
      target: 'timeline',
      batchSize: timelineMoreBatch,
    });
  }

  return rows;
}
