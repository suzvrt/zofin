import type { UpcomingLedgerEntry } from '@/services/financial';
import type { EconomicTransaction } from '@/types';
import { formatTransactionSectionDate, transactionDayKey } from '@/utils/format';

export type TransactionListItem =
  | { kind: 'date'; id: string; label: string }
  | { kind: 'transaction'; id: string; item: EconomicTransaction };

/** Insere separadores de data entre transações já ordenadas por data (mais recente primeiro). */
export function buildTransactionListWithDateSections(
  transactions: EconomicTransaction[]
): TransactionListItem[] {
  const items: TransactionListItem[] = [];
  let lastDayKey = '';

  for (const tx of transactions) {
    const dayKey = transactionDayKey(tx.date);
    if (dayKey !== lastDayKey) {
      lastDayKey = dayKey;
      items.push({
        kind: 'date',
        id: `date:${dayKey}`,
        label: formatTransactionSectionDate(tx.date),
      });
    }
    items.push({ kind: 'transaction', id: tx.id, item: tx });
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
