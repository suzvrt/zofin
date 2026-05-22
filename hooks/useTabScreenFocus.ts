import { useCallback, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasTabCache, type TabCacheKey } from '@/services/tab-data-cache';
import { prefetchSecondaryTabs } from '@/services/tab-prefetch';

type Options = {
  /** After this tab loads, warm caches for the other main tabs. */
  prefetchSiblings?: boolean;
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
  const [showPlaceholder, setShowPlaceholder] = useState(
    () => insets.top > 0 && !hasTabCache(cacheKey)
  );

  useFocusEffect(
    useCallback(() => {
      if (insets.top > 0) {
        setShowPlaceholder(!hasTabCache(cacheKey));
      }

      let cancelled = false;
      const run = async () => {
        await refresh();
        if (!cancelled && insets.top > 0) setShowPlaceholder(false);
      };
      void run();

      let prefetchTask: { cancel: () => void } | null = null;
      if (options?.prefetchSiblings) {
        prefetchTask = InteractionManager.runAfterInteractions(() => {
          prefetchSecondaryTabs(cacheKey);
        });
      }

      return () => {
        cancelled = true;
        prefetchTask?.cancel();
      };
    }, [cacheKey, refresh, options?.prefetchSiblings, insets.top])
  );

  return { showPlaceholder };
}
