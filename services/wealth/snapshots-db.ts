import db from '@/database';
import type { DailySnapshot, WealthSnapshotInput } from '@/types/wealth';

export function deleteSnapshotsFrom(date: string): void {
  db.runSync('DELETE FROM daily_snapshots WHERE date >= ?', [date]);
}

export function deleteAllSnapshots(): void {
  db.runSync('DELETE FROM daily_snapshots');
}

export function upsertDailySnapshots(rows: WealthSnapshotInput[]): void {
  if (rows.length === 0) return;
  const createdAt = new Date().toISOString();
  db.withTransactionSync(() => {
    for (const row of rows) {
      db.runSync(
        `INSERT INTO daily_snapshots (date, totalAssets, liquidAssets, investmentsValue, createdAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(date) DO UPDATE SET
           totalAssets = excluded.totalAssets,
           liquidAssets = excluded.liquidAssets,
           investmentsValue = excluded.investmentsValue,
           createdAt = excluded.createdAt`,
        [
          row.date,
          row.totalAssets,
          row.liquidAssets,
          row.investmentsValue,
          createdAt,
        ]
      );
    }
  });
}

export function getSnapshotsInRange(
  start: string,
  end: string
): DailySnapshot[] {
  return db.getAllSync<DailySnapshot>(
    `SELECT * FROM daily_snapshots
     WHERE date >= ? AND date <= ?
     ORDER BY date ASC`,
    [start, end]
  );
}

export function getEarliestSnapshotDate(): string | null {
  const row = db.getFirstSync<{ date: string }>(
    'SELECT date FROM daily_snapshots ORDER BY date ASC LIMIT 1'
  );
  return row?.date ?? null;
}

export function getLatestSnapshot(): DailySnapshot | null {
  return (
    db.getFirstSync<DailySnapshot>(
      'SELECT * FROM daily_snapshots ORDER BY date DESC LIMIT 1'
    ) ?? null
  );
}
