import { useCallback, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasTabCache, type TabCacheKey } from '@/services/tab-data-cache';
import { prefetchSecondaryTabs } from '@/services/tab-prefetch';

/** Extra idle after refresh before warming sibling tab caches. */
const PREFETCH_AFTER_REFRESH_MS = 100;

type Options = {
  /** After this tab loads, warm caches for the other main tabs. */
  prefetchSiblings?: boolean;
  /** Delay before refresh (ms). 0 = immediate (default). */
  deferRefreshMs?: number;
  /** Sync on focus, before deferred refresh (e.g. reapply in-memory snapshot). */
  onFocusSync?: () => void;
};

/**
 * Runs refresh on focus. Exposes whether we should show skeleton placeholders
 * (no cached snapshot yet for this tab).
 */
export function useTabScreenFocus(
  cacheKey: TabCacheKey,
  refresh: () => void | Promise<void>,
  options?: Options
): { showPlaceholder: boolean } {
  const insets = useSafeAreaInsets();
  const deferRefreshMs = options?.deferRefreshMs ?? 0;
  const prefetchSiblings = options?.prefetchSiblings ?? false;
  const onFocusSync = options?.onFocusSync;

  const [showPlaceholder, setShowPlaceholder] = useState(
    () => insets.top > 0 && !hasTabCache(cacheKey)
  );

  useFocusEffect(
    useCallback(() => {
      onFocusSync?.();

      if (insets.top > 0) {
        setShowPlaceholder(!hasTabCache(cacheKey));
      }

      let cancelled = false;
      let refreshTimer: ReturnType<typeof setTimeout> | null = null;
      let prefetchTimer: ReturnType<typeof setTimeout> | null = null;
      let prefetchTask: { cancel: () => void } | null = null;

      const schedulePrefetch = () => {
        prefetchTimer = setTimeout(() => {
          if (cancelled) return;
          prefetchTask = InteractionManager.runAfterInteractions(() => {
            if (!cancelled) prefetchSecondaryTabs(cacheKey);
          });
        }, PREFETCH_AFTER_REFRESH_MS);
      };

      const runRefresh = async () => {
        await refresh();
        if (cancelled) return;
        if (insets.top > 0) setShowPlaceholder(false);
        if (prefetchSiblings) schedulePrefetch();
      };

      if (deferRefreshMs > 0) {
        refreshTimer = setTimeout(() => void runRefresh(), deferRefreshMs);
      } else {
        void runRefresh();
      }

      return () => {
        cancelled = true;
        if (refreshTimer) clearTimeout(refreshTimer);
        if (prefetchTimer) clearTimeout(prefetchTimer);
        prefetchTask?.cancel();
      };
    }, [
      cacheKey,
      refresh,
      deferRefreshMs,
      prefetchSiblings,
      onFocusSync,
      insets.top,
    ])
  );

  return { showPlaceholder };
}
