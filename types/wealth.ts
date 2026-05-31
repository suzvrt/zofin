export type WealthViewMode = 'total' | 'liquid' | 'investments';

export type WealthPeriodId =
  | '7d'
  | '30d'
  | '3m'
  | '6m'
  | '1y'
  | 'all';

export type WealthPeriodPreset = {
  id: WealthPeriodId;
  label: string;
  days: number | null;
};

export type DailySnapshot = {
  id: number;
  date: string;
  totalAssets: number;
  liquidAssets: number;
  investmentsValue: number;
  createdAt: string;
};

export type WealthSnapshotInput = {
  date: string;
  totalAssets: number;
  liquidAssets: number;
  investmentsValue: number;
};

export type WealthPoint = {
  date: string;
  value: number;
  totalAssets: number;
  liquidAssets: number;
  investmentsValue: number;
};

export type WealthMetrics = {
  currentValue: number;
  absoluteGrowth: number;
  percentGrowth: number;
  periodStart: string;
  periodEnd: string;
  liquidShare: number;
  investmentsShare: number;
};

export type WealthSeriesResult = {
  points: WealthPoint[];
  metrics: WealthMetrics;
  viewMode: WealthViewMode;
};
