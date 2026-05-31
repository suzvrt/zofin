export {
  WEALTH_PERIOD_PRESETS,
  resolveWealthPeriod,
  todayIso,
} from '@/services/wealth/period';
export { computeCurrentWealth } from '@/services/wealth/current';
export type { CurrentWealth } from '@/services/wealth/current';
export {
  rebuildAllWealthSnapshots,
  rebuildWealthSnapshotsFrom,
} from '@/services/wealth/rebuild';
export { notifyWealthDataChanged } from '@/services/wealth/invalidate';
export {
  getWealthSeries,
  buildWealthSeries,
  pointDelta,
} from '@/services/wealth/series';
export {
  getWealthSeriesCached,
  getCachedCurrentWealth,
  invalidateWealthCache,
} from '@/services/wealth/cache';
export {
  isWealthHistoryInitialized,
  markWealthHistoryInitialized,
  clearWealthHistoryInitialized,
} from '@/services/wealth/settings';
export {
  deleteAllSnapshots,
  getSnapshotsInRange,
} from '@/services/wealth/snapshots-db';

import { invalidateWealthCache } from '@/services/wealth/cache';
import { rebuildAllWealthSnapshots } from '@/services/wealth/rebuild';
import {
  isWealthHistoryInitialized,
  markWealthHistoryInitialized,
} from '@/services/wealth/settings';

/** Executa reconstrução histórica uma única vez após instalar a funcionalidade. */
export function ensureWealthHistoryInitialized(): void {
  if (isWealthHistoryInitialized()) return;
  rebuildAllWealthSnapshots();
  invalidateWealthCache();
  markWealthHistoryInitialized();
}

/** Após restaurar backup — reconstrói histórico completo. */
export function rebuildWealthAfterRestore(): void {
  rebuildAllWealthSnapshots();
  invalidateWealthCache();
  markWealthHistoryInitialized();
}
