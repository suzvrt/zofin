import db from '@/database';
import { getAccounts } from '@/services/accounts';
import { getInvestments } from '@/services/investments';
import { createInvestmentYield } from '@/services/income-services/create-income';
import { createSnapshot } from '@/services/investment-snapshots';
import { clearTabCache } from '@/services/tab-data-cache';
import {
  addRealizedYield,
  recordInvestmentMovement,
} from '@/services/investment-transactions';
import { getCdiAnnualRate } from '@/services/investment-settings';
import { resolveAccountAnnualRate } from '@/utils/account-yield-calculations';
import { dailyRateFromAnnual } from '@/utils/investment-calculations';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';

type FinancialPendingKind = 'yield_account' | 'fixed_income';

export type FinancialPendingStaleness = 'fresh' | 'stale_30' | 'stale_60';

export type FinancialPendingItem = {
  id: number;
  kind: FinancialPendingKind;
  accountId: number | null;
  investmentId: number | null;
  title: string;
  typeLabel: string;
  principal: number;
  estimatedYield: number;
  lastUpdateAt: string;
  daysSinceLastUpdate: number;
  staleness: FinancialPendingStaleness;
};

export type FinancialPendingSummary = {
  count: number;
  oldestDaysWithoutUpdate: number | null;
  maxStaleness: FinancialPendingStaleness | null;
};

function parseDate(value: string): Date {
  return new Date(value);
}

function daysBetween(from: string, to: Date): number {
  const start = parseDate(from);
  const diffMs = to.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function monthBucket(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

function getStaleness(days: number): FinancialPendingStaleness {
  if (days > 60) return 'stale_60';
  if (days > 30) return 'stale_30';
  return 'fresh';
}

function ensureMonthlyPendingGenerated(now = new Date()): void {
  generateAccountYieldPendings(now);
  generateFixedIncomePendings(now);
}

function getLastYieldUpdateForAccount(accountId: number): string | null {
  const row = db.getFirstSync<{ lastUpdateAt: string }>(
    `SELECT COALESCE(MAX(createdAt), NULL) AS lastUpdateAt
     FROM transactions
     WHERE accountId = ?
       AND (
         transactionType = 'investment_yield'
         OR (transactionType = 'income' AND incomeType = 'investment_yield')
       )`,
    [accountId]
  );
  return row?.lastUpdateAt ?? null;
}

function getLastYieldUpdateForInvestment(investmentId: number): string | null {
  const row = db.getFirstSync<{ lastUpdateAt: string }>(
    `SELECT COALESCE(MAX(createdAt), NULL) AS lastUpdateAt
     FROM transactions
     WHERE investmentId = ?
       AND (
         transactionType = 'investment_yield'
         OR (transactionType = 'income' AND incomeType = 'investment_yield')
       )`,
    [investmentId]
  );
  return row?.lastUpdateAt ?? null;
}

function getLastInvestmentSnapshotUpdate(investmentId: number): string | null {
  const row = db.getFirstSync<{ lastUpdateAt: string }>(
    `SELECT COALESCE(MAX(createdAt), NULL) AS lastUpdateAt
     FROM investment_snapshots
     WHERE investmentId = ?`,
    [investmentId]
  );
  return row?.lastUpdateAt ?? null;
}

function latestIso(...values: Array<string | null | undefined>): string | null {
  let latest: string | null = null;
  let latestMs = -1;
  for (const value of values) {
    if (!value) continue;
    const ms = new Date(value).getTime();
    if (Number.isNaN(ms)) continue;
    if (ms > latestMs) {
      latestMs = ms;
      latest = value;
    }
  }
  return latest;
}

function hasOpenPendingForAccount(accountId: number): boolean {
  const row = db.getFirstSync<{ id: number }>(
    `SELECT id FROM financial_pending_items
     WHERE kind = 'yield_account' AND accountId = ? AND status = 'open'
     LIMIT 1`,
    [accountId]
  );
  return !!row;
}

function hasOpenPendingForInvestment(investmentId: number): boolean {
  const row = db.getFirstSync<{ id: number }>(
    `SELECT id FROM financial_pending_items
     WHERE kind = 'fixed_income' AND investmentId = ? AND status = 'open'
     LIMIT 1`,
    [investmentId]
  );
  return !!row;
}

function generateAccountYieldPendings(now = new Date()): void {
  const accounts = getAccounts().filter((a) => a.accountType === 'yield_account');
  if (accounts.length === 0) return;

  const todayBucket = monthBucket(now);
  const cdi = getCdiAnnualRate();

  for (const acc of accounts) {
    if (hasOpenPendingForAccount(acc.id)) continue;

    const lastYield =
      getLastYieldUpdateForAccount(acc.id) ?? acc.createdAt;
    const lastDate = parseDate(lastYield);
    const lastBucket = monthBucket(lastDate);

    if (todayBucket <= lastBucket) continue;

    const days = daysBetween(lastYield, now);
    if (days <= 0 || acc.currentBalance <= 0) continue;

    // Projeta rendimento proporcional desde a última atualização.
    const config = {
      accountType: acc.accountType,
      yieldType: acc.yieldType,
      percentageOfCDI: acc.percentageOfCDI,
      fixedAnnualRate: acc.fixedAnnualRate,
    } as const;

    const annual = resolveAccountAnnualRate(config, cdi);
    const estimatedYield =
      annual > 0 ? acc.currentBalance * dailyRateFromAnnual(annual) * days : 0;

    const createdAt = now.toISOString();

    db.runSync(
      `INSERT INTO financial_pending_items
        (kind, accountId, investmentId, lastUpdateAt, estimatedYield, status, createdAt)
       VALUES ('yield_account', ?, NULL, ?, ?, 'open', ?)`,
      [acc.id, lastYield, estimatedYield, createdAt]
    );
  }
}

function generateFixedIncomePendings(now = new Date()): void {
  const investments = getInvestments(false).filter(
    (inv) => inv.type === 'fixed_income' && inv.status === 'active'
  );
  if (investments.length === 0) return;

  const todayBucket = monthBucket(now);

  for (const inv of investments) {
    if (hasOpenPendingForInvestment(inv.id)) continue;

    const lastYield = latestIso(
      getLastYieldUpdateForInvestment(inv.id),
      getLastInvestmentSnapshotUpdate(inv.id),
      inv.createdAt,
      inv.startDate
    ) ?? inv.startDate;
    const lastDate = parseDate(lastYield);
    const lastBucket = monthBucket(lastDate);

    if (todayBucket <= lastBucket) continue;

    const days = daysBetween(lastYield, now);
    if (days <= 0 || inv.currentValue <= 0) continue;

    // Aproxima rendimento diário a partir do valor atual e taxa anual efetiva.
    const annualRate = (() => {
      const totalLifetimeDays = daysBetween(inv.startDate, now);
      if (totalLifetimeDays <= 0 || inv.investedAmount <= 0) return 0;
      const totalGain =
        inv.currentValue - inv.investedAmount - inv.realizedYield;
      if (totalGain <= 0) return 0;
      const dailyGain = totalGain / totalLifetimeDays;
      const impliedDailyRate = dailyGain / inv.currentValue;
      return impliedDailyRate * 365;
    })();

    if (annualRate <= 0) continue;
    const dailyRate = dailyRateFromAnnual(annualRate);
    const estimatedYield = inv.currentValue * dailyRate * days;
    const createdAt = now.toISOString();

    db.runSync(
      `INSERT INTO financial_pending_items
        (kind, accountId, investmentId, lastUpdateAt, estimatedYield, status, createdAt)
       VALUES ('fixed_income', NULL, ?, ?, ?, 'open', ?)`,
      [inv.id, lastYield, estimatedYield, createdAt]
    );
  }
}

function mapRowToItem(
  row: {
    id: number;
    kind: FinancialPendingKind;
    accountId: number | null;
    investmentId: number | null;
    lastUpdateAt: string;
    estimatedYield: number;
  },
  now: Date
): FinancialPendingItem | null {
  if (row.kind === 'yield_account') {
    if (!row.accountId) return null;
    const acc = getAccounts().find((a) => a.id === row.accountId);
    if (!acc) return null;
    const effectiveLastUpdate =
      latestIso(getLastYieldUpdateForAccount(acc.id), acc.createdAt) ??
      row.lastUpdateAt;
    const days = daysBetween(effectiveLastUpdate, now);
    const staleness = getStaleness(days);
    const cdi = getCdiAnnualRate();
    const annual = resolveAccountAnnualRate(
      {
        accountType: acc.accountType,
        yieldType: acc.yieldType,
        percentageOfCDI: acc.percentageOfCDI,
        fixedAnnualRate: acc.fixedAnnualRate,
      },
      cdi
    );
    const estimatedYield =
      annual > 0 && acc.currentBalance > 0
        ? acc.currentBalance * dailyRateFromAnnual(annual) * days
        : row.estimatedYield;
    return {
      id: row.id,
      kind: row.kind,
      accountId: row.accountId,
      investmentId: null,
      title: acc.name,
      typeLabel: 'Conta remunerada',
      principal: acc.currentBalance,
      estimatedYield,
      lastUpdateAt: effectiveLastUpdate,
      daysSinceLastUpdate: days,
      staleness,
    };
  }

  if (!row.investmentId) return null;
  const inv = getInvestments(false).find((i) => i.id === row.investmentId);
  if (!inv) return null;
  const effectiveLastUpdate =
    latestIso(
      getLastYieldUpdateForInvestment(inv.id),
      getLastInvestmentSnapshotUpdate(inv.id),
      inv.createdAt,
      inv.startDate
    ) ?? row.lastUpdateAt;
  const days = daysBetween(effectiveLastUpdate, now);
  const staleness = getStaleness(days);
  const totalLifetimeDays = daysBetween(inv.startDate, now);
  const totalGain = inv.currentValue - inv.investedAmount - inv.realizedYield;
  const annualRate =
    totalLifetimeDays > 0 && inv.investedAmount > 0 && totalGain > 0
      ? ((totalGain / totalLifetimeDays) / inv.currentValue) * 365
      : 0;
  const estimatedYield =
    annualRate > 0
      ? inv.currentValue * dailyRateFromAnnual(annualRate) * days
      : row.estimatedYield;

  return {
    id: row.id,
    kind: row.kind,
    accountId: null,
    investmentId: row.investmentId,
    title: inv.name,
    typeLabel: 'Renda fixa',
    principal: inv.currentValue,
    estimatedYield,
    lastUpdateAt: effectiveLastUpdate,
    daysSinceLastUpdate: days,
    staleness,
  };
}

export function getOpenFinancialPendings(now = new Date()): FinancialPendingItem[] {
  ensureMonthlyPendingGenerated(now);

  const rows = db.getAllSync<{
    id: number;
    kind: FinancialPendingKind;
    accountId: number | null;
    investmentId: number | null;
    lastUpdateAt: string;
    estimatedYield: number;
  }>(
    `SELECT id, kind, accountId, investmentId, lastUpdateAt, estimatedYield
     FROM financial_pending_items
     WHERE status = 'open'
     ORDER BY lastUpdateAt ASC`
  );

  const items: FinancialPendingItem[] = [];
  for (const row of rows) {
    const mapped = mapRowToItem(row, now);
    if (mapped) items.push(mapped);
  }
  return items;
}

export function getFinancialPendingSummary(now = new Date()): FinancialPendingSummary {
  const items = getOpenFinancialPendings(now);
  if (items.length === 0) {
    return {
      count: 0,
      oldestDaysWithoutUpdate: null,
      maxStaleness: null,
    };
  }

  let oldest = 0;
  let maxStaleness: FinancialPendingStaleness = 'fresh';

  for (const item of items) {
    if (item.daysSinceLastUpdate > oldest) oldest = item.daysSinceLastUpdate;
    if (item.staleness === 'stale_60') {
      maxStaleness = 'stale_60';
    } else if (item.staleness === 'stale_30' && maxStaleness === 'fresh') {
      maxStaleness = 'stale_30';
    }
  }

  return {
    count: items.length,
    oldestDaysWithoutUpdate: oldest,
    maxStaleness,
  };
}

export function confirmFinancialPending(params: {
  pendingId: number;
  amount: number;
  creditDate: string;
  description?: string;
  destinationAccountId?: number;
}): void {
  const row = db.getFirstSync<{
    id: number;
    kind: FinancialPendingKind;
    accountId: number | null;
    investmentId: number | null;
    lastUpdateAt: string;
  }>(
    `SELECT id, kind, accountId, investmentId, lastUpdateAt
     FROM financial_pending_items
     WHERE id = ? AND status = 'open'`,
    [params.pendingId]
  );

  if (!row) {
    throw new Error('Pendência não encontrada ou já concluída.');
  }

  const amount = params.amount;
  if (amount <= 0) throw new Error('Informe um valor válido.');

  const description = params.description?.trim() || 'Rendimento confirmado manualmente';

  let completedTransactionId: number | null = null;

  if (row.kind === 'yield_account') {
    if (!row.accountId) {
      throw new Error('Conta de destino não encontrada para a pendência.');
    }
    completedTransactionId = createInvestmentYield({
      accountId: row.accountId,
      amount,
      description,
      createdAt: params.creditDate,
    });
  } else {
    if (!row.investmentId) {
      throw new Error('Investimento não encontrado para a pendência.');
    }

    // Para renda fixa, confirmação = atualizar valor atual (manualCurrentValue) e snapshot.
    // `amount` aqui representa o valor total atual confirmado pelo usuário.
    const confirmedCurrentValue = amount;
    db.runSync(`UPDATE investments SET manualCurrentValue = ? WHERE id = ?`, [
      confirmedCurrentValue,
      row.investmentId,
    ]);
    createSnapshot(row.investmentId, confirmedCurrentValue, params.creditDate.slice(0, 10));
  }

  const completedAt = new Date().toISOString();

  db.runSync(
    `UPDATE financial_pending_items
     SET status = 'completed',
         completedAt = ?,
         completedTransactionId = ?
     WHERE id = ?`,
    [completedAt, completedTransactionId, row.id]
  );

  notifyWealthDataChanged(params.creditDate);
  // UI caches: ensure investments + home recompute immediately after confirm.
  clearTabCache('investments');
  clearTabCache('index');
}

export function getYieldLastUpdateLabel(input: {
  lastUpdateAt: string | null;
  now?: Date;
}): { label: string; staleness: FinancialPendingStaleness } {
  const now = input.now ?? new Date();
  if (!input.lastUpdateAt) {
    return { label: 'Nunca atualizado', staleness: 'stale_60' };
  }
  const days = daysBetween(input.lastUpdateAt, now);
  const staleness = getStaleness(days);
  if (days === 0) {
    return { label: 'Atualizado hoje', staleness };
  }
  if (days === 1) {
    return { label: 'Atualizado há 1 dia', staleness };
  }
  return { label: `Atualizado há ${days} dias`, staleness };
}

