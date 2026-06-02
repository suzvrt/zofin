/**
 * Tabela PRICE: parcelas fixas com juros compostos.
 * juros = 0 cai no caso linear (P / n).
 */

/** Valor da parcela fixa. `monthlyInterest` em decimal (0.02 = 2% a.m.). */
export function priceInstallment(
  principal: number,
  monthlyInterest: number,
  installments: number
): number {
  if (installments <= 0) return 0;
  if (monthlyInterest <= 0) return principal / installments;
  const factor = Math.pow(1 + monthlyInterest, installments);
  return (principal * monthlyInterest * factor) / (factor - 1);
}

/** Total pago no parcelamento = parcela × número de parcelas. */
export function priceTotalPaid(
  principal: number,
  monthlyInterest: number,
  installments: number
): number {
  return priceInstallment(principal, monthlyInterest, installments) * installments;
}
