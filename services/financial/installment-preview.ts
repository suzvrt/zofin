import { addMonths, formatCompetenceLabel, splitInstallmentAmounts } from '@/utils/billing';
import { formatCurrency } from '@/utils/format';

export type InstallmentPreview = {
  count: number;
  perInstallment: number;
  amounts: number[];
  firstDate: Date;
  firstLabel: string;
  summaryLine: string;
  firstLine: string;
};

function formatMonthYear(date: Date): string {
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Preview de parcelamento para o formulário de nova transação. */
export function getInstallmentPreview(
  totalAmount: number,
  installments: number,
  purchaseDateIso: string
): InstallmentPreview | null {
  if (totalAmount <= 0) return null;

  const count = Math.max(1, Math.floor(installments));
  const amounts = splitInstallmentAmounts(totalAmount, count);
  const baseDate = new Date(purchaseDateIso);
  if (Number.isNaN(baseDate.getTime())) return null;

  const firstDate = baseDate;
  const perInstallment = amounts[0];

  const summaryLine =
    count === 1
      ? `${formatCurrency(totalAmount)} à vista`
      : `${count}x de ${formatCurrency(perInstallment)}`;

  const firstLabel = formatMonthYear(firstDate);
  const firstLine =
    count === 1
      ? `Cobrança: ${firstLabel}`
      : `Primeira parcela: ${firstLabel}`;

  return {
    count,
    perInstallment,
    amounts,
    firstDate,
    firstLabel,
    summaryLine,
    firstLine,
  };
}

/** Rótulos de competência de fatura para cada parcela (útil em debug/tooltips). */
export function getInstallmentCompetenceLabels(
  purchaseDateIso: string,
  count: number,
  closingDay: number,
  getCompetence: (date: Date, closingDay: number) => string
): string[] {
  const base = new Date(purchaseDateIso);
  return Array.from({ length: count }, (_, i) => {
    const d = addMonths(base, i);
    return formatCompetenceLabel(getCompetence(d, closingDay));
  });
}
