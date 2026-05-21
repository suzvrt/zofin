import {
  addMonthsToCompetence,
  competenceToPurchaseDate,
  splitInstallmentAmounts,
} from '@/utils/billing';

export type FutureInstallmentLine = {
  installmentNumber: number;
  competence: string;
  amount: number;
  purchaseDate: string;
  isCurrent: boolean;
};

export type GenerateFutureInstallmentsInput = {
  installmentAmount: number;
  currentInstallment: number;
  totalInstallments: number;
  anchorCompetence: string;
  purchaseDate: string;
};

/**
 * Gera parcelas da compra importada: competência informada = parcela atual;
 * parcelas seguintes avançam mês a mês.
 */
export function generateFutureInstallments(
  input: GenerateFutureInstallmentsInput
): FutureInstallmentLine[] {
  const totalInstallments = Math.max(1, Math.floor(input.totalInstallments));
  const current = Math.min(
    Math.max(1, Math.floor(input.currentInstallment)),
    totalInstallments
  );

  const totalAmount =
    totalInstallments <= 1
      ? input.installmentAmount
      : Math.round(input.installmentAmount * totalInstallments * 100) / 100;

  const amounts = splitInstallmentAmounts(totalAmount, totalInstallments);
  const lines: FutureInstallmentLine[] = [];

  for (let n = current; n <= totalInstallments; n++) {
    const offset = n - current;
    const competence = addMonthsToCompetence(input.anchorCompetence, offset);
    const purchaseDate =
      offset === 0 ? input.purchaseDate : competenceToPurchaseDate(competence);

    lines.push({
      installmentNumber: n,
      competence,
      amount: amounts[n - 1],
      purchaseDate,
      isCurrent: n === current,
    });
  }

  return lines;
}
