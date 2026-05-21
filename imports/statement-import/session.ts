import type { StatementImportSession } from '@/imports/statement-import/types';

let activeSession: StatementImportSession | null = null;

export function setStatementImportSession(session: StatementImportSession): void {
  activeSession = session;
}

export function getStatementImportSession(): StatementImportSession | null {
  return activeSession;
}

export function clearStatementImportSession(): void {
  activeSession = null;
}
