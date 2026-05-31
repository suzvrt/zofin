import type {
  WealthPoint,
  WealthSeriesResult,
  WealthViewMode,
  WealthPeriodId,
  WealthMetrics,
} from '@/types/wealth';
import {
  computeCurrentWealth,
  type CurrentWealth,
} from '@/services/wealth/current';
import { getSnapshotsInRange } from '@/services/wealth/snapshots-db';
import { resolveWealthPeriod, todayIso } from '@/services/wealth/period';
import type { DailySnapshot } from '@/types/wealth';

/** Pontos entregues ao gráfico (evita SVG pesado com milhares de nós). */
const MAX_CHART_POINTS = 180;

function valueForMode(
  snap: Pick<DailySnapshot, 'totalAssets' | 'liquidAssets' | 'investmentsValue'>,
  mode: WealthViewMode
): number {
  switch (mode) {
    case 'liquid':
      return snap.liquidAssets;
    case 'investments':
      return snap.investmentsValue;
    default:
      return snap.totalAssets;
  }
}

function mapSnapshotsToPoints(
  snapshots: DailySnapshot[],
  mode: WealthViewMode
): WealthPoint[] {
  return snapshots.map((snap) => ({
    date: snap.date,
    value: valueForMode(snap, mode),
    totalAssets: snap.totalAssets,
    liquidAssets: snap.liquidAssets,
    investmentsValue: snap.investmentsValue,
  }));
}

function downsampleChartPoints(points: WealthPoint[], max: number): WealthPoint[] {
  if (points.length <= max) return points;
  const first = points[0];
  const last = points[points.length - 1];
  const middle = points.slice(1, -1);
  const budget = Math.max(2, max) - 2;
  const step = Math.ceil(middle.length / budget);
  const sampled: WealthPoint[] = [first];
  for (let i = 0; i < middle.length; i += step) {
    sampled.push(middle[i]);
  }
  if (sampled[sampled.length - 1]?.date !== last.date) {
    sampled.push(last);
  }
  return sampled;
}

function wealthAsSnapshot(current: CurrentWealth) {
  return {
    totalAssets: current.totalAssets,
    liquidAssets: current.liquidAssets,
    investmentsValue: current.investmentsValue,
  };
}

function appendTodayPoint(
  points: WealthPoint[],
  mode: WealthViewMode,
  current: CurrentWealth
): WealthPoint[] {
  const today = todayIso();
  const last = points[points.length - 1];
  const snap = wealthAsSnapshot(current);
  const todayPoint: WealthPoint = {
    date: today,
    value: valueForMode(snap, mode),
    totalAssets: current.totalAssets,
    liquidAssets: current.liquidAssets,
    investmentsValue: current.investmentsValue,
  };

  if (!last) return [todayPoint];
  if (last.date < today) return [...points, todayPoint];
  if (last.date === today) {
    return [...points.slice(0, -1), todayPoint];
  }
  return points;
}

function buildMetrics(
  firstValueInPeriod: number,
  mode: WealthViewMode,
  periodStart: string,
  periodEnd: string,
  current: CurrentWealth
): WealthMetrics {
  const liveValue =
    mode === 'liquid'
      ? current.liquidAssets
      : mode === 'investments'
        ? current.investmentsValue
        : current.totalAssets;

  const absoluteGrowth = liveValue - firstValueInPeriod;
  const percentGrowth =
    firstValueInPeriod !== 0
      ? (absoluteGrowth / Math.abs(firstValueInPeriod)) * 100
      : 0;

  const total = current.totalAssets;
  const liquidShare = total > 0 ? (current.liquidAssets / total) * 100 : 0;
  const investmentsShare = total > 0 ? (current.investmentsValue / total) * 100 : 0;

  return {
    currentValue: liveValue,
    absoluteGrowth,
    percentGrowth,
    periodStart,
    periodEnd,
    liquidShare,
    investmentsShare,
  };
}

export function buildWealthSeries(
  mode: WealthViewMode,
  period: WealthPeriodId,
  current: CurrentWealth
): WealthSeriesResult {
  const { start, end } = resolveWealthPeriod(period);
  const snapshots = getSnapshotsInRange(start, end);

  let fullPoints = mapSnapshotsToPoints(snapshots, mode);

  if (fullPoints.length === 0) {
    fullPoints = appendTodayPoint([], mode, current);
  } else {
    fullPoints = appendTodayPoint(fullPoints, mode, current);
  }

  const firstValueInPeriod =
    fullPoints[0]?.value ?? valueForMode(wealthAsSnapshot(current), mode);
  const chartPoints = downsampleChartPoints(fullPoints, MAX_CHART_POINTS);
  const metrics = buildMetrics(firstValueInPeriod, mode, start, end, current);

  return { points: chartPoints, metrics, viewMode: mode };
}

/** @deprecated Preferir getWealthSeriesCached — mantido para testes diretos. */
export function getWealthSeries(
  mode: WealthViewMode,
  period: WealthPeriodId
): WealthSeriesResult {
  return buildWealthSeries(mode, period, computeCurrentWealth());
}

/** Variação do ponto em relação ao anterior na série exibida. */
export function pointDelta(
  points: WealthPoint[],
  index: number
): number | null {
  if (index <= 0 || index >= points.length) return null;
  return points[index].value - points[index - 1].value;
}
