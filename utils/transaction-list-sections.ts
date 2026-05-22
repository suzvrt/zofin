import type { UpcomingLedgerEntry } from '@/services/financial';
import type { EconomicTransaction } from '@/types';
import { formatTransactionSectionDate, transactionDayKey } from '@/utils/format';

export type TransactionListItem =
  | { kind: 'date'; id: string; label: string }
  | { kind: 'transaction'; id: string; item: EconomicTransaction };

export type TransactionListRow =
  | (TransactionListItem & { animateEnter?: boolean; enterIndex?: number })
  | { kind: 'load-more'; id: 'transactions-load-more'; batchSize: number };

export type BuildTransactionListRowsOptions = {
  /** Índice na lista de transações: itens com índice >= baseline animam entrada após "mostrar mais". */
  loadMoreBaseline?: number;
  loadMoreBatch?: number;
};

/** Insere separadores de data entre transações já ordenadas por data (mais recente primeiro). */
export function buildTransactionListWithDateSections(
  transactions: EconomicTransaction[]
): TransactionListItem[] {
  return buildTransactionListRows(transactions);
}

/** Lista com separadores de data, metadados de animação e botão "mostrar mais" opcional. */
export function buildTransactionListRows(
  transactions: EconomicTransaction[],
  options?: BuildTransactionListRowsOptions
): TransactionListRow[] {
  const baseline = options?.loadMoreBaseline ?? 0;
  const items: TransactionListRow[] = [];
  let lastDayKey = '';

  for (let i = 0; i < transactions.length; i++) {
    const tx = transactions[i];
    const dayKey = transactionDayKey(tx.date);
    const animateEnter = baseline > 0 && i >= baseline;
    const enterIndex = animateEnter ? i - baseline : undefined;

    if (dayKey !== lastDayKey) {
      lastDayKey = dayKey;
      items.push({
        kind: 'date',
        id: `date:${dayKey}`,
        label: formatTransactionSectionDate(tx.date),
        animateEnter,
        enterIndex,
      });
    }
    items.push({
      kind: 'transaction',
      id: tx.id,
      item: tx,
      animateEnter,
      enterIndex,
    });
  }

  if (options?.loadMoreBatch != null && options.loadMoreBatch > 0) {
    items.push({ kind: 'load-more', id: 'transactions-load-more', batchSize: options.loadMoreBatch });
  }

  return items;
}

export type UpcomingListItem =
  | { kind: 'date'; id: string; label: string }
  | { kind: 'entry'; id: string; entry: UpcomingLedgerEntry };

function upcomingEntryIso(entry: UpcomingLedgerEntry): string {
  return entry.kind === 'credit' ? entry.item.date : entry.item.scheduledDate;
}

/** Separadores por data para lançamentos futuros (ordem cronológica ascendente). */
export function buildUpcomingListWithDateSections(
  entries: UpcomingLedgerEntry[]
): UpcomingListItem[] {
  const items: UpcomingListItem[] = [];
  let lastDayKey = '';

  for (const entry of entries) {
    const iso = upcomingEntryIso(entry);
    const dayKey = transactionDayKey(iso);
    if (dayKey !== lastDayKey) {
      lastDayKey = dayKey;
      items.push({
        kind: 'date',
        id: `date:${dayKey}`,
        label: formatTransactionSectionDate(iso),
      });
    }
    const id = entry.kind === 'credit' ? entry.item.id : entry.item.id;
    items.push({ kind: 'entry', id, entry });
  }

  return items;
}
