import db from '@/database';
import type { InvestmentStatus, MaturityBehavior } from '@/constants/investment';
import type {
  CreateFiiInput,
  CreateFixedIncomeInput,
  Investment,
  InvestmentDashboard,
} from '@/types/investments';
import { getCdiAnnualRate } from '@/services/investment-settings';
import {
  createSnapshot,
  deleteSnapshotsForInvestment,
} from '@/services/investment-snapshots';
import { enrichPatrimony } from '@/utils/investment-helpers';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';
import type { FixedIncomeSubtype } from '@/constants/investment';

export type InvestmentRow = {
  id: number;
  name: string;
  type: 'fixed_income' | 'fii';
  subtype: string | null;
  initialValue: number;
  startDate: string;
  notes: string | null;
  createdAt: string;
  rateType: 'cdi_percent' | 'fixed_annual' | null;
  cdiPercent: number | null;
  fixedAnnualRate: number | null;
  manualCurrentValue: number | null;
  ticker: string | null;
  quantity: number | null;
  averagePrice: number | null;
  currentQuote: number | null;
  monthlyDividend: number | null;
  institution: string | null;
  maturityDate: string | null;
  maturityBehavior: MaturityBehavior;
  defaultDestinationAccountId: number | null;
  realizedYield: number;
  status: InvestmentStatus;
};

function enrich(row: InvestmentRow): Investment {
  const cdi = getCdiAnnualRate();
  const patrimony = enrichPatrimony(
    {
      type: row.type,
      subtype: row.subtype as Investment['subtype'],
      initialValue: row.initialValue,
      startDate: row.startDate,
      status: row.status ?? 'active',
      rateType: row.rateType,
      cdiPercent: row.cdiPercent,
      fixedAnnualRate: row.fixedAnnualRate,
      manualCurrentValue: row.manualCurrentValue,
      quantity: row.quantity,
      currentQuote: row.currentQuote,
      realizedYield: row.realizedYield,
    },
    cdi
  );
  return {
    ...row,
    subtype: row.subtype as Investment['subtype'],
    maturityBehavior: row.maturityBehavior ?? 'manual_redemption',
    status: row.status ?? 'active',
    realizedYield: patrimony.realizedYield,
    unrealizedYield: patrimony.unrealizedYield,
    investedAmount: patrimony.investedAmount,
    initialValue: row.initialValue,
    currentValue: patrimony.currentValue,
    estimatedReturnPct: patrimony.estimatedReturnPct,
  };
}

export function getInvestments(includeClosed = false): Investment[] {
  const rows = db.getAllSync<InvestmentRow>(
    includeClosed
      ? 'SELECT * FROM investments ORDER BY createdAt DESC'
      : `SELECT * FROM investments WHERE status = 'active' ORDER BY createdAt DESC`
  );
  return rows.map(enrich);
}

export function getInvestment(id: number): Investment | null {
  const row = db.getFirstSync<InvestmentRow>(
    'SELECT * FROM investments WHERE id = ?',
    [id]
  );
  if (!row) return null;
  return enrich(row);
}

export function getDashboard(): InvestmentDashboard {
  const items = getInvestments();
  let totalInvested = 0;
  let totalInitial = 0;
  let totalRealizedYield = 0;
  let totalUnrealizedYield = 0;
  let fixedIncomeTotal = 0;
  let fiiTotal = 0;
  let fiiPassiveIncomeMonthly = 0;

  for (const inv of items) {
    totalInvested += inv.currentValue;
    totalInitial += inv.investedAmount;
    totalRealizedYield += inv.realizedYield;
    totalUnrealizedYield += inv.unrealizedYield;
    if (inv.type === 'fixed_income') fixedIncomeTotal += inv.currentValue;
    else {
      fiiTotal += inv.currentValue;
      fiiPassiveIncomeMonthly += inv.monthlyDividend ?? 0;
    }
  }

  const returnPct =
    totalInitial > 0 ? ((totalInvested - totalInitial) / totalInitial) * 100 : 0;

  const allActive = db.getAllSync<{ id: number }>(
    `SELECT id FROM investments WHERE status = 'active'`
  );

  return {
    totalInvested,
    totalInitial,
    totalRealizedYield,
    totalUnrealizedYield,
    returnPct,
    fixedIncomeTotal,
    fiiTotal,
    fiiPassiveIncomeMonthly,
    count: items.length,
    activeCount: allActive.length,
  };
}

export function createFixedIncome(input: CreateFixedIncomeInput): Investment {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO investments
      (name, type, subtype, initialValue, startDate, notes, createdAt,
       rateType, cdiPercent, fixedAnnualRate, manualCurrentValue,
       institution, maturityDate, maturityBehavior, defaultDestinationAccountId)
     VALUES (?, 'fixed_income', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.subtype,
      input.initialValue,
      input.startDate,
      input.notes?.trim() || null,
      createdAt,
      input.rateType,
      input.cdiPercent ?? null,
      input.fixedAnnualRate ?? null,
      input.manualCurrentValue ?? null,
      input.institution?.trim() || null,
      input.maturityDate ?? null,
      input.maturityBehavior ?? 'manual_redemption',
      input.defaultDestinationAccountId ?? null,
    ]
  );
  const inv = getInvestment(result.lastInsertRowId)!;
  createSnapshot(inv.id, inv.currentValue);
  notifyWealthDataChanged(input.startDate);
  return inv;
}

export function createFii(input: CreateFiiInput): Investment {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO investments
      (name, type, subtype, initialValue, startDate, notes, createdAt,
       ticker, quantity, averagePrice, currentQuote, monthlyDividend, status)
     VALUES (?, 'fii', NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
    [
      input.name.trim(),
      input.quantity * input.averagePrice,
      input.startDate,
      input.notes?.trim() || null,
      createdAt,
      input.ticker.trim().toUpperCase(),
      input.quantity,
      input.averagePrice,
      input.currentQuote,
      input.monthlyDividend ?? null,
    ]
  );
  const inv = getInvestment(result.lastInsertRowId)!;
  createSnapshot(inv.id, inv.currentValue);
  notifyWealthDataChanged(input.startDate);
  return inv;
}

export function updateFixedIncome(
  id: number,
  input: CreateFixedIncomeInput
): Investment {
  db.runSync(
    `UPDATE investments SET
      name = ?, subtype = ?, initialValue = ?, startDate = ?, notes = ?,
      rateType = ?, cdiPercent = ?, fixedAnnualRate = ?, manualCurrentValue = ?,
      institution = ?, maturityDate = ?, maturityBehavior = ?,
      defaultDestinationAccountId = ?,
      ticker = NULL, quantity = NULL, averagePrice = NULL,
      currentQuote = NULL, monthlyDividend = NULL
     WHERE id = ? AND type = 'fixed_income'`,
    [
      input.name.trim(),
      input.subtype,
      input.initialValue,
      input.startDate,
      input.notes?.trim() || null,
      input.rateType,
      input.cdiPercent ?? null,
      input.fixedAnnualRate ?? null,
      input.manualCurrentValue ?? null,
      input.institution?.trim() || null,
      input.maturityDate ?? null,
      input.maturityBehavior ?? 'manual_redemption',
      input.defaultDestinationAccountId ?? null,
      id,
    ]
  );
  const inv = getInvestment(id)!;
  createSnapshot(id, inv.currentValue);
  notifyWealthDataChanged(input.startDate);
  return inv;
}

export function updateFii(id: number, input: CreateFiiInput): Investment {
  db.runSync(
    `UPDATE investments SET
      name = ?, initialValue = ?, startDate = ?, notes = ?,
      ticker = ?, quantity = ?, averagePrice = ?, currentQuote = ?,
      monthlyDividend = ?,
      rateType = NULL, cdiPercent = NULL, fixedAnnualRate = NULL,
      manualCurrentValue = NULL, subtype = NULL
     WHERE id = ? AND type = 'fii'`,
    [
      input.name.trim(),
      input.quantity * input.averagePrice,
      input.startDate,
      input.notes?.trim() || null,
      input.ticker.trim().toUpperCase(),
      input.quantity,
      input.averagePrice,
      input.currentQuote,
      input.monthlyDividend ?? null,
      id,
    ]
  );
  const inv = getInvestment(id)!;
  createSnapshot(id, inv.currentValue);
  notifyWealthDataChanged(input.startDate);
  return inv;
}

export function deleteInvestment(id: number): void {
  const inv = getInvestment(id);
  db.withTransactionSync(() => {
    deleteSnapshotsForInvestment(id);
    db.runSync('DELETE FROM investments WHERE id = ?', [id]);
  });
  notifyWealthDataChanged(inv?.startDate);
}
