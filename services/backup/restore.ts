import db from '@/database';
import { invalidateCategoryMapCache } from '@/services/category-services/categories';
import { rebuildWealthAfterRestore } from '@/services/wealth';
import {
  AUTOINCREMENT_TABLES,
  BACKUP_DELETE_ORDER,
  BACKUP_INSERT_ORDER,
  type BackupTableName,
} from '@/services/backup/constants';
import type { AppBackupPayload, BackupRow } from '@/services/backup/types';

function deleteAllUserData(): void {
  for (const table of BACKUP_DELETE_ORDER) {
    db.runSync(`DELETE FROM ${table}`);
  }
}

function insertRows(table: BackupTableName, rows: BackupRow[]): void {
  if (rows.length === 0) return;

  const columns = Object.keys(rows[0]);
  if (columns.length === 0) return;

  const placeholders = columns.map(() => '?').join(', ');
  const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;

  for (const row of rows) {
    const values = columns.map((column) => row[column] ?? null);
    db.runSync(sql, values as (string | number | null)[]);
  }
}

function syncSqliteSequence(table: BackupTableName, rows: BackupRow[]): void {
  if (!AUTOINCREMENT_TABLES.includes(table)) return;

  if (rows.length === 0) {
    db.runSync('DELETE FROM sqlite_sequence WHERE name = ?', [table]);
    return;
  }

  let maxId = 0;
  for (const row of rows) {
    const id = row.id;
    if (typeof id === 'number' && id > maxId) {
      maxId = id;
    }
  }

  const existing = db.getFirstSync<{ seq: number }>(
    'SELECT seq FROM sqlite_sequence WHERE name = ?',
    [table]
  );

  if (existing) {
    db.runSync('UPDATE sqlite_sequence SET seq = ? WHERE name = ?', [maxId, table]);
  } else if (maxId > 0) {
    db.runSync('INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)', [table, maxId]);
  }
}

export function restoreBackupPayload(payload: AppBackupPayload): void {
  db.withTransactionSync(() => {
    deleteAllUserData();

    for (const table of BACKUP_INSERT_ORDER) {
      insertRows(table, payload.tables[table] ?? []);
    }

    for (const table of AUTOINCREMENT_TABLES) {
      syncSqliteSequence(table, payload.tables[table] ?? []);
    }
  });
  invalidateCategoryMapCache();
  rebuildWealthAfterRestore();
}
