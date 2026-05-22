import type { BackupTableName } from '@/services/backup/constants';

export type BackupRow = Record<string, unknown>;

export type BackupTables = Record<BackupTableName, BackupRow[]>;

export type AppBackupPayload = {
  formatVersion: number;
  appVersion: string;
  exportedAt: string;
  tables: BackupTables;
};

export type BackupSummary = Record<BackupTableName, number>;

export type BackupValidationResult =
  | { ok: true; payload: AppBackupPayload; summary: BackupSummary }
  | { ok: false; error: string };
