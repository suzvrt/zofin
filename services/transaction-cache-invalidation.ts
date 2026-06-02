import { clearTabCache } from '@/services/tab-data-cache';

/** Invalida caches afetados por criar/editar/excluir transações. */
export function invalidateAfterTransactionWrite(): void {
  clearTabCache('transactions');
  clearTabCache('index');
}
