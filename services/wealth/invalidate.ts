import { InteractionManager } from 'react-native';

import { invalidateWealthCache } from '@/services/wealth/cache';
import { rebuildWealthSnapshotsFrom } from '@/services/wealth/rebuild';
import { minIsoDate, todayIso } from '@/services/wealth/period';

let rebuildScheduled = false;
let pendingFromDate: string | null = null;

function flushPendingRebuild(): void {
  rebuildScheduled = false;
  const from = pendingFromDate ?? todayIso();
  pendingFromDate = null;
  rebuildWealthSnapshotsFrom(from);
  invalidateWealthCache();
}

/**
 * Marca snapshots a partir de `fromDate` para recálculo.
 * Várias chamadas no mesmo tick são agrupadas (mantém a data mais antiga).
 */
export function notifyWealthDataChanged(fromDate?: string): void {
  const day = (fromDate ?? todayIso()).slice(0, 10);
  pendingFromDate = pendingFromDate
    ? minIsoDate(pendingFromDate, day)
    : day;

  if (rebuildScheduled) return;
  rebuildScheduled = true;
  InteractionManager.runAfterInteractions(() => {
    flushPendingRebuild();
  });
}
