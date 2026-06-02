import { syncPayables } from '@/services/payable-sync';

const DEBOUNCE_MS = 30_000;
let lastSyncAt = 0;
let syncPromise: Promise<void> | null = null;

/** Sync de compromissos com debounce para focus frequente (Home/Bills). */
export async function syncPayablesDebounced(force = false): Promise<void> {
  const now = Date.now();
  if (!force && now - lastSyncAt < DEBOUNCE_MS) {
    return syncPromise ?? Promise.resolve();
  }

  lastSyncAt = now;
  syncPromise = syncPayables().finally(() => {
    syncPromise = null;
  });
  return syncPromise;
}

/** Reseta o debounce (ex.: após ação explícita do usuário). */
export function resetPayablesSyncDebounce(): void {
  lastSyncAt = 0;
}
