import db from '@/database';
import { getCdiAnnualRate } from '@/services/investment-settings';
import {
  deleteAllSnapshots,
  deleteSnapshotsFrom,
  upsertDailySnapshots,
} from '@/services/wealth/snapshots-db';
import { enumerateDays, minIsoDate, todayIso } from '@/services/wealth/period';
import type { WealthSnapshotInput } from '@/types/wealth';
import {
  estimateFixedIncomeValue,
  resolveAnnualRate,
} from '@/utils/investment-calculations';

type AccountMeta = {
  id: number;
  initialBalance: number;
  createdDay: string;
};

type TxDeltaRow = {
  day: string;
  accountId: number;
  delta: number;
};

type InvestmentMeta = {
  id: number;
  type: 'fixed_income' | 'fii';
  initialValue: number;
  startDate: string;
  status: string;
  rateType: 'cdi_percent' | 'fixed_annual' | null;
  cdiPercent: number | null;
  fixedAnnualRate: number | null;
  manualCurrentValue: number | null;
  quantity: number | null;
  currentQuote: number | null;
  closeDay: string | null;
};

type InvSnapshotRow = {
  investmentId: number;
  date: string;
  value: number;
};

function dayFromIso(iso: string): string {
  return iso.slice(0, 10);
}

function resolveTimelineStart(): string {
  const rows = db.getAllSync<{ d: string }>(`
    SELECT MIN(d) AS d FROM (
      SELECT date(createdAt) AS d FROM accounts
      UNION ALL
      SELECT date(createdAt) AS d FROM transactions
      UNION ALL
      SELECT date(startDate) AS d FROM investments
      UNION ALL
      SELECT date(createdAt) AS d FROM investments
    )
  `);
  return rows[0]?.d ?? todayIso();
}

function loadAccountMeta(): AccountMeta[] {
  return db.getAllSync<AccountMeta>(`
    SELECT id, initialBalance, date(createdAt) AS createdDay
    FROM accounts
  `);
}

function loadTxDeltasByDay(): Map<string, Map<number, number>> {
  const rows = db.getAllSync<TxDeltaRow>(`
    SELECT date(createdAt) AS day, accountId,
      SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) AS delta
    FROM transactions
    GROUP BY day, accountId
    ORDER BY day
  `);
  const map = new Map<string, Map<number, number>>();
  for (const row of rows) {
    let dayMap = map.get(row.day);
    if (!dayMap) {
      dayMap = new Map();
      map.set(row.day, dayMap);
    }
    dayMap.set(row.accountId, (dayMap.get(row.accountId) ?? 0) + row.delta);
  }
  return map;
}

function loadInvestments(): InvestmentMeta[] {
  const rows = db.getAllSync<
    Omit<InvestmentMeta, 'closeDay'> & { closeDay: string | null }
  >(`
    SELECT
      i.id, i.type, i.initialValue, i.startDate, i.status,
      i.rateType, i.cdiPercent, i.fixedAnnualRate, i.manualCurrentValue,
      i.quantity, i.currentQuote,
      (
        SELECT MAX(date(t.createdAt))
        FROM transactions t
        WHERE t.investmentId = i.id
          AND t.transactionType = 'investment_withdrawal'
      ) AS closeDay
    FROM investments i
  `);

  return rows.map((r) => ({
    ...r,
    closeDay: r.status === 'active' ? null : r.closeDay,
  }));
}

function loadInvestmentSnapshots(): Map<number, InvSnapshotRow[]> {
  const rows = db.getAllSync<InvSnapshotRow>(`
    SELECT investmentId, date, value
    FROM investment_snapshots
    ORDER BY investmentId, date ASC
  `);
  const map = new Map<number, InvSnapshotRow[]>();
  for (const row of rows) {
    const list = map.get(row.investmentId) ?? [];
    list.push(row);
    map.set(row.investmentId, list);
  }
  return map;
}

function snapshotValueOnOrBefore(
  snapshots: InvSnapshotRow[] | undefined,
  day: string
): number | null {
  if (!snapshots?.length) return null;
  let value: number | null = null;
  for (const snap of snapshots) {
    if (snap.date <= day) value = snap.value;
    else break;
  }
  return value;
}

function investmentValueOnDay(
  inv: InvestmentMeta,
  day: string,
  snapshots: Map<number, InvSnapshotRow[]>,
  today: string
): number {
  const startDay = dayFromIso(inv.startDate);
  if (day < startDay) return 0;

  if (inv.closeDay && day > inv.closeDay) return 0;

  const snaps = snapshots.get(inv.id);
  const snapValue = snapshotValueOnOrBefore(snaps, day);
  if (snapValue != null) return snapValue;

  if (inv.type === 'fixed_income') {
    if (
      inv.manualCurrentValue != null &&
      inv.manualCurrentValue > 0 &&
      day >= today
    ) {
      return inv.manualCurrentValue;
    }
    const annual = resolveAnnualRate(
      inv.rateType,
      getCdiAnnualRate(),
      inv.cdiPercent,
      inv.fixedAnnualRate
    );
    return estimateFixedIncomeValue(
      inv.initialValue,
      annual,
      inv.startDate,
      new Date(`${day}T12:00:00`)
    );
  }

  const qty = inv.quantity ?? 0;
  const quote = inv.currentQuote ?? 0;
  if (day >= today && qty > 0 && quote > 0) {
    return qty * quote;
  }
  return inv.initialValue;
}

function computeLiquidByDay(
  accounts: AccountMeta[],
  txByDay: Map<string, Map<number, number>>,
  days: string[]
): Map<string, number> {
  const balances = new Map<number, number>();
  const activated = new Set<number>();
  const result = new Map<string, number>();

  for (const day of days) {
    for (const account of accounts) {
      if (!activated.has(account.id) && account.createdDay <= day) {
        balances.set(account.id, account.initialBalance);
        activated.add(account.id);
      }
    }

    const deltas = txByDay.get(day);
    if (deltas) {
      for (const [accountId, delta] of deltas) {
        if (!balances.has(accountId)) {
          const meta = accounts.find((a) => a.id === accountId);
          balances.set(accountId, meta?.initialBalance ?? 0);
          activated.add(accountId);
        }
        balances.set(accountId, (balances.get(accountId) ?? 0) + delta);
      }
    }

    let total = 0;
    for (const value of balances.values()) {
      total += value;
    }
    result.set(day, total);
  }

  return result;
}

function buildSnapshotsForRange(
  start: string,
  end: string
): WealthSnapshotInput[] {
  const accounts = loadAccountMeta();
  const txByDay = loadTxDeltasByDay();
  const investments = loadInvestments();
  const invSnapshots = loadInvestmentSnapshots();
  const today = todayIso();
  const days = enumerateDays(start, end);
  const liquidByDay = computeLiquidByDay(accounts, txByDay, days);
  const rows: WealthSnapshotInput[] = [];

  for (const day of days) {
    let investmentsValue = 0;
    for (const inv of investments) {
      investmentsValue += investmentValueOnDay(
        inv,
        day,
        invSnapshots,
        today
      );
    }
    const liquidAssets = liquidByDay.get(day) ?? 0;
    rows.push({
      date: day,
      liquidAssets,
      investmentsValue,
      totalAssets: liquidAssets + investmentsValue,
    });
  }

  return rows;
}

/** Reconstrói todo o histórico diário. */
export function rebuildAllWealthSnapshots(): void {
  const start = resolveTimelineStart();
  const end = todayIso();
  deleteAllSnapshots();
  const rows = buildSnapshotsForRange(start, end);
  upsertDailySnapshots(rows);
}

/** Recalcula snapshots a partir de uma data (inclusiva). */
export function rebuildWealthSnapshotsFrom(fromDate: string): void {
  const start = minIsoDate(fromDate, resolveTimelineStart());
  const end = todayIso();
  deleteSnapshotsFrom(start);
  const rows = buildSnapshotsForRange(start, end);
  upsertDailySnapshots(rows);
}
