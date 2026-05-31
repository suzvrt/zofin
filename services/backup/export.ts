import Constants from 'expo-constants';

import { APP_BACKUP_FILE_PREFIX } from '@/constants/branding';
import db from '@/database';
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_TABLES,
  type BackupTableName,
} from '@/services/backup/constants';
import type { AppBackupPayload, BackupSummary } from '@/services/backup/types';

function readTableRows(table: BackupTableName): Record<string, unknown>[] {
  return db.getAllSync<Record<string, unknown>>(`SELECT * FROM ${table}`);
}

export function buildBackupPayload(): AppBackupPayload {
  const tables = {} as AppBackupPayload['tables'];

  for (const table of BACKUP_TABLES) {
    tables[table] = readTableRows(table);
  }

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    appVersion: Constants.expoConfig?.version ?? '1.0.0',
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function summarizeBackup(payload: AppBackupPayload): BackupSummary {
  const summary = {} as BackupSummary;
  for (const table of BACKUP_TABLES) {
    summary[table] = payload.tables[table]?.length ?? 0;
  }
  return summary;
}

export function serializeBackup(payload: AppBackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function backupFileName(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${APP_BACKUP_FILE_PREFIX}-${y}-${m}-${d}.json`;
}
