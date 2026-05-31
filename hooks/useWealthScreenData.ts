import { useCallback, useEffect, useRef, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { getWealthSeriesCached, invalidateWealthCache } from '@/services/wealth';
import type { WealthPeriodId, WealthSeriesResult, WealthViewMode } from '@/types/wealth';

export type WealthTransition = {
  fromHeroValue: number | undefined;
  counterAnimKey: number;
};

export function useWealthScreenData(
  viewMode: WealthViewMode,
  period: WealthPeriodId
) {
  const [series, setSeries] = useState<WealthSeriesResult>(() =>
    getWealthSeriesCached('total', '30d')
  );
  const [transition, setTransition] = useState<WealthTransition>({
    fromHeroValue: undefined,
    counterAnimKey: 0,
  });

  const seriesRef = useRef(series);
  const isFirstMount = useRef(true);
  const counterKeyRef = useRef(0);

  seriesRef.current = series;

  const applyLoad = useCallback((mode: WealthViewMode, p: WealthPeriodId, animate: boolean) => {
    const prev = seriesRef.current;
    const next = getWealthSeriesCached(mode, p);
    seriesRef.current = next;

    if (animate && !isFirstMount.current) {
      counterKeyRef.current += 1;
      setTransition({
        fromHeroValue: prev.metrics.currentValue,
        counterAnimKey: counterKeyRef.current,
      });
    }
    if (isFirstMount.current) isFirstMount.current = false;

    setSeries(next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (isFirstMount.current) return;
      const task = InteractionManager.runAfterInteractions(() => {
        applyLoad(viewMode, period, false);
      });
      return () => task.cancel();
    }, [viewMode, period, applyLoad])
  );

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      applyLoad(viewMode, period, true);
    });
    return () => task.cancel();
  }, [viewMode, period, applyLoad]);

  const refresh = useCallback(() => {
    invalidateWealthCache();
    applyLoad(viewMode, period, false);
  }, [viewMode, period, applyLoad]);

  return { series, transition, refresh };
}
