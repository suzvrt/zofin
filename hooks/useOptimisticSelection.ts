import { startTransition, useCallback, useEffect, useState } from 'react';

/**
 * Updates filter UI state now, loads list data in a transition so chips don't freeze.
 * Use when SQLite reads block the JS thread (Histórico, compras do cartão, etc.).
 */
export function runOptimisticFilterReload(
  applyCriteria: () => void,
  loadData: () => void
): void {
  applyCriteria();
  startTransition(loadData);
}

/**
 * Pairs optimistic filter updates with list reload feedback (`isReloading`).
 * Set `isReloading` in applyCriteria (urgent) and clear it after `loadData` (transition).
 */
export function useListFilterReload() {
  const [isReloading, setIsReloading] = useState(false);

  const runReload = useCallback((applyCriteria: () => void, loadData: () => void) => {
    runOptimisticFilterReload(
      () => {
        applyCriteria();
        setIsReloading(true);
      },
      () => {
        try {
          loadData();
        } finally {
          setIsReloading(false);
        }
      }
    );
  }, []);

  return { isReloading, runReload };
}

/**
 * Shows the user's selection immediately while `committed` updates after heavy work.
 * Pair `select` with SQLite / sync loaders so chips and toggles don't look frozen.
 */
export function useOptimisticSelection<T>(committed: T) {
  const [pending, setPending] = useState<T | null>(null);
  const display = pending ?? committed;

  useEffect(() => {
    if (pending !== null && pending === committed) {
      setPending(null);
    }
  }, [committed, pending]);

  const select = useCallback((next: T, apply: () => void) => {
    setPending(next);
    startTransition(apply);
  }, []);

  const clearPending = useCallback(() => setPending(null), []);

  return { display, select, clearPending };
}
