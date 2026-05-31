import type {
  WealthPeriodId,
  WealthSeriesResult,
  WealthViewMode,
} from '@/types/wealth';
import {
  computeCurrentWealth,
  type CurrentWealth,
} from '@/services/wealth/current';
import { buildWealthSeries } from '@/services/wealth/series';

const MODES: WealthViewMode[] = ['total', 'liquid', 'investments'];

let cachedCurrent: CurrentWealth | null = null;
const seriesByKey = new Map<string, WealthSeriesResult>();

function cacheKey(mode: WealthViewMode, period: WealthPeriodId): string {
  return `${mode}:${period}`;
}

export function getCachedCurrentWealth(): CurrentWealth {
  if (!cachedCurrent) {
    cachedCurrent = computeCurrentWealth();
  }
  return cachedCurrent;
}

export function invalidateWealthCache(): void {
  cachedCurrent = null;
  seriesByKey.clear();
}

/** Pré-aquece as 3 visões do mesmo período (troca de aba instantânea). */
function warmSeriesCacheForPeriod(period: WealthPeriodId): void {
  for (const mode of MODES) {
    const key = cacheKey(mode, period);
    if (!seriesByKey.has(key)) {
      seriesByKey.set(
        key,
        buildWealthSeries(mode, period, getCachedCurrentWealth())
      );
    }
  }
}

export function getWealthSeriesCached(
  mode: WealthViewMode,
  period: WealthPeriodId
): WealthSeriesResult {
  const key = cacheKey(mode, period);
  const hit = seriesByKey.get(key);
  if (hit) return hit;

  warmSeriesCacheForPeriod(period);
  return seriesByKey.get(key)!;
}
