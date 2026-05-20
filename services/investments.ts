import db from '@/database';
import type {
  CreateFiiInput,
  CreateFixedIncomeInput,
  Investment,
  InvestmentDashboard,
} from '@/types/investments';
import {
  computeReturnPct,
  resolveCurrentValue,
} from '@/utils/investment-calculations';
import { getCdiAnnualRate } from '@/services/investment-settings';
import {
  createSnapshot,
  deleteSnapshotsForInvestment,
} from '@/services/investment-snapshots';

type InvestmentRow = {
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
};

function enrich(row: InvestmentRow, cdiAnnual: number): Investment {
  const base = { ...row, subtype: row.subtype as Investment['subtype'] };
  const currentValue = resolveCurrentValue(base, cdiAnnual);
  return {
    ...base,
    currentValue,
    estimatedReturnPct: computeReturnPct(row.initialValue, currentValue),
  };
}

export function getInvestments(): Investment[] {
  const cdi = getCdiAnnualRate();
  const rows = db.getAllSync<InvestmentRow>(
    'SELECT * FROM investments ORDER BY createdAt DESC'
  );
  return rows.map((r) => enrich(r, cdi));
}

export function getInvestment(id: number): Investment | null {
  const row = db.getFirstSync<InvestmentRow>(
    'SELECT * FROM investments WHERE id = ?',
    [id]
  );
  if (!row) return null;
  return enrich(row, getCdiAnnualRate());
}

export function getDashboard(): InvestmentDashboard {
  const items = getInvestments();
  let totalInvested = 0;
  let totalInitial = 0;
  let fixedIncomeTotal = 0;
  let fiiTotal = 0;
  let fiiPassiveIncomeMonthly = 0;

  for (const inv of items) {
    totalInvested += inv.currentValue;
    totalInitial += inv.initialValue;
    if (inv.type === 'fixed_income') fixedIncomeTotal += inv.currentValue;
    else {
      fiiTotal += inv.currentValue;
      fiiPassiveIncomeMonthly += inv.monthlyDividend ?? 0;
    }
  }

  return {
    totalInvested,
    totalInitial,
    returnPct: computeReturnPct(totalInitial, totalInvested),
    fixedIncomeTotal,
    fiiTotal,
    fiiPassiveIncomeMonthly,
    count: items.length,
  };
}

export function createFixedIncome(input: CreateFixedIncomeInput): Investment {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO investments
      (name, type, subtype, initialValue, startDate, notes, createdAt,
       rateType, cdiPercent, fixedAnnualRate, manualCurrentValue)
     VALUES (?, 'fixed_income', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    ]
  );
  const inv = getInvestment(result.lastInsertRowId)!;
  createSnapshot(inv.id, inv.currentValue);
  return inv;
}

export function createFii(input: CreateFiiInput): Investment {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO investments
      (name, type, subtype, initialValue, startDate, notes, createdAt,
       ticker, quantity, averagePrice, currentQuote, monthlyDividend)
     VALUES (?, 'fii', NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      id,
    ]
  );
  const inv = getInvestment(id)!;
  createSnapshot(id, inv.currentValue);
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
  return inv;
}

export function deleteInvestment(id: number): void {
  db.withTransactionSync(() => {
    deleteSnapshotsForInvestment(id);
    db.runSync('DELETE FROM investments WHERE id = ?', [id]);
  });
}
