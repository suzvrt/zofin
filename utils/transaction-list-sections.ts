import type { UpcomingLedgerEntry } from '@/services/financial';
import type { EconomicTransaction } from '@/types';
import { formatTransactionSectionDate, transactionDayKey } from '@/utils/format';

export type TransactionListItem =
  | { kind: 'date'; id: string; label: string }
  | { kind: 'transaction'; id: string; item: EconomicTransaction };

export type TransactionListRow =
  | {
      kind: 'date-group';
      id: string;
      label: string;
      items: EconomicTransaction[];
      animateEnter?: boolean;
      enterIndex?: number;
    }
  | { kind: 'load-more'; id: 'transactions-load-more'; batchSize: number };

export type BuildTransactionListRowsOptions = {
  /** Índice na lista de transações: itens com índice >= baseline animam entrada após "mostrar mais". */
  loadMoreBaseline?: number;
  loadMoreBatch?: number;
};

/**
 * Achata grupos em itens alternados `date` + `transaction` (um item de lista por linha).
 * Preferir `buildTransactionListRows` + `TransactionDateGroupSection` quando as linhas
 * do mesmo dia compartilham um `GroupedListCard`.
 */
export function buildTransactionListWithDateSections(
  transactions: EconomicTransaction[]
): TransactionListItem[] {
  const rows = buildTransactionListRows(transactions);
  const items: TransactionListItem[] = [];
  for (const row of rows) {
    if (row.kind === 'date-group') {
      items.push({ kind: 'date', id: row.id, label: row.label });
      for (const tx of row.items) {
        items.push({ kind: 'transaction', id: tx.id, item: tx });
      }
    }
  }
  return items;
}

/** Lista agrupada por data, metadados de animação e botão "mostrar mais" opcional. */
export function buildTransactionListRows(
  transactions: EconomicTransaction[],
  options?: BuildTransactionListRowsOptions
): TransactionListRow[] {
  const baseline = options?.loadMoreBaseline ?? 0;
  const items: TransactionListRow[] = [];
  let lastDayKey = '';
  let groupItems: EconomicTransaction[] = [];
  let groupLabel = '';
  let groupStartIndex = 0;

  const flushGroup = () => {
    if (groupItems.length === 0) return;
    const animateEnter = baseline > 0 && groupStartIndex >= baseline;
    items.push({
      kind: 'date-group',
      id: `date:${lastDayKey}`,
      label: groupLabel,
      items: groupItems,
      animateEnter,
      enterIndex: animateEnter ? groupStartIndex - baseline : undefined,
    });
    groupItems = [];
  };

  for (let i = 0; i < transactions.length; i++) {
    const tx = transactions[i];
    const dayKey = transactionDayKey(tx.date);

    if (dayKey !== lastDayKey) {
      flushGroup();
      lastDayKey = dayKey;
      groupLabel = formatTransactionSectionDate(tx.date);
      groupStartIndex = i;
    }
    groupItems.push(tx);
  }
  flushGroup();

  if (options?.loadMoreBatch != null && options.loadMoreBatch > 0) {
    items.push({ kind: 'load-more', id: 'transactions-load-more', batchSize: options.loadMoreBatch });
  }

  return items;
}

export type UpcomingListItem =
  | { kind: 'date'; id: string; label: string }
  | { kind: 'entry'; id: string; entry: UpcomingLedgerEntry }
  | { kind: 'load-more'; id: 'upcoming-load-more'; batchSize: number };

function upcomingEntryIso(entry: UpcomingLedgerEntry): string {
  return entry.kind === 'credit' ? entry.item.date : entry.item.scheduledDate;
}

export type BuildUpcomingListOptions = {
  loadMoreBatch?: number;
};

/** Separadores por data para lançamentos futuros (ordem cronológica ascendente). */
export function buildUpcomingListWithDateSections(
  entries: UpcomingLedgerEntry[],
  options?: BuildUpcomingListOptions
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

  if (options?.loadMoreBatch != null && options.loadMoreBatch > 0) {
    items.push({
      kind: 'load-more',
      id: 'upcoming-load-more',
      batchSize: options.loadMoreBatch,
    });
  }

  return items;
}
