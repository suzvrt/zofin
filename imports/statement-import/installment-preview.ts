import {
  addMonthsToCompetence,
  formatCompetenceLabel,
  splitInstallmentAmounts,
} from '@/utils/billing';
import { isStatementPaymentLine } from '@/imports/statement-import/payment-detection';
import type { ReviewImportItem } from '@/imports/statement-import/types';

export type InstallmentScheduleLine = {
  installmentNumber: number;
  competence: string;
  competenceLabel: string;
  amount: number;
  isCurrent: boolean;
  isFuture: boolean;
};

export function totalPurchaseAmount(item: ReviewImportItem): number {
  if (item.totalInstallments <= 1) return item.amount;
  return Math.round(item.amount * item.totalInstallments * 100) / 100;
}

export function buildItemInstallmentSchedule(
  item: ReviewImportItem,
  anchorCompetence: string
): InstallmentScheduleLine[] {
  const total = Math.max(1, item.totalInstallments);
  const current = Math.min(Math.max(1, item.currentInstallment), total);
  const amounts =
    total > 1
      ? splitInstallmentAmounts(totalPurchaseAmount(item), total)
      : [item.amount];

  const lines: InstallmentScheduleLine[] = [];
  for (let n = current; n <= total; n++) {
    const offset = n - current;
    const competence = addMonthsToCompetence(anchorCompetence, offset);
    lines.push({
      installmentNumber: n,
      competence,
      competenceLabel: formatCompetenceLabel(competence),
      amount: amounts[n - 1] ?? item.amount,
      isCurrent: n === current,
      isFuture: n > current,
    });
  }
  return lines;
}

export type ImportSummaryPreview = {
  parcelledCount: number;
  installmentOnlyCount: number;
  futureInstallmentLines: number;
  competencesAffected: string[];
  competenceLabels: string[];
};

export function buildImportSummaryPreview(
  items: ReviewImportItem[],
  anchorCompetence: string
): ImportSummaryPreview {
  const active = items.filter(
    (i) => !i.excluded && !i.isDuplicate && !isStatementPaymentLine(i)
  );
  let parcelledCount = 0;
  let installmentOnlyCount = 0;
  let futureInstallmentLines = 0;
  const competenceSet = new Set<string>();

  for (const item of active) {
    const schedule = buildItemInstallmentSchedule(item, anchorCompetence);
    if (item.totalInstallments > 1) parcelledCount += 1;
    else installmentOnlyCount += 1;

    for (const line of schedule) {
      competenceSet.add(line.competence);
      if (line.isFuture) futureInstallmentLines += 1;
    }
  }

  const competencesAffected = [...competenceSet].sort();
  return {
    parcelledCount,
    installmentOnlyCount,
    futureInstallmentLines,
    competencesAffected,
    competenceLabels: competencesAffected.map(formatCompetenceLabel),
  };
}
