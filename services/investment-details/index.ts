import db from '@/database';
import { getInvestment } from '@/services/investments';
import { createSnapshot, getSnapshots } from '@/services/investment-snapshots';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';
import { clearTabCache } from '@/services/tab-data-cache';

export function getInvestmentDetails(investmentId: number): {
  investment: NonNullable<ReturnType<typeof getInvestment>>;
  snapshots: ReturnType<typeof getSnapshots>;
  lastUpdatedAt: string | null;
} {
  const investment = getInvestment(investmentId);
  if (!investment) throw new Error('Investimento não encontrado.');
  const snapshots = getSnapshots(investmentId, 50);
  const lastUpdatedAt = snapshots[0]?.createdAt ?? null;
  return { investment, snapshots, lastUpdatedAt };
}

export function setInvestmentManualValue(input: {
  investmentId: number;
  /** Valor total atual confirmado pelo usuário. */
  currentValue: number;
  /** ISO timestamp (ex.: hojeIso()) */
  dateIso: string;
}): void {
  if (input.currentValue <= 0) throw new Error('Informe um valor válido.');
  const dateKey = input.dateIso.slice(0, 10);

  const inv = getInvestment(input.investmentId);
  if (!inv) throw new Error('Investimento não encontrado.');
  if (inv.type !== 'fixed_income') {
    throw new Error('Ajuste manual de valor está disponível apenas para renda fixa.');
  }

  db.runSync(`UPDATE investments SET manualCurrentValue = ? WHERE id = ?`, [
    input.currentValue,
    input.investmentId,
  ]);

  createSnapshot(input.investmentId, input.currentValue, dateKey);
  notifyWealthDataChanged(input.dateIso);

  // Força recálculo imediato nas telas principais.
  clearTabCache('investments');
  clearTabCache('index');
}

