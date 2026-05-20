import db from '@/database';
import type { InvestmentSnapshot } from '@/types/investments';

export function getSnapshots(investmentId: number, limit = 50): InvestmentSnapshot[] {
  return db.getAllSync<InvestmentSnapshot>(
    `SELECT * FROM investment_snapshots
     WHERE investmentId = ?
     ORDER BY date DESC
     LIMIT ?`,
    [investmentId, limit]
  );
}

export function createSnapshot(
  investmentId: number,
  value: number,
  date?: string
): InvestmentSnapshot {
  const snapshotDate = date ?? new Date().toISOString().slice(0, 10);
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO investment_snapshots (investmentId, date, value, createdAt)
     VALUES (?, ?, ?, ?)`,
    [investmentId, snapshotDate, value, createdAt]
  );
  return {
    id: result.lastInsertRowId,
    investmentId,
    date: snapshotDate,
    value,
    createdAt,
  };
}

export function deleteSnapshotsForInvestment(investmentId: number): void {
  db.runSync('DELETE FROM investment_snapshots WHERE investmentId = ?', [
    investmentId,
  ]);
}
