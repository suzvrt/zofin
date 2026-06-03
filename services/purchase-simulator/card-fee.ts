/**
 * Taxa total no prazo (cartão/loja): fixa + incremento × (n − 1), para n ≥ 2.
 * Ex.: 3,5% + 1,5% × (n−1) → 2x = 5%, 3x = 6,5%.
 */

export function storeCardTotalRatePercent(
  installments: number,
  fixedPercent: number,
  perInstallmentPercent: number
): number {
  const n = Math.max(1, Math.floor(installments));
  if (n < 2) return 0;
  return fixedPercent + perInstallmentPercent * (n - 1);
}

/** Total pago no bloco financiado (B1: taxa total sobre o principal). */
export function financedTotalWithStoreRate(
  principal: number,
  installments: number,
  fixedPercent: number,
  perInstallmentPercent: number
): number {
  if (principal <= 0) return 0;
  const rate = storeCardTotalRatePercent(
    installments,
    fixedPercent,
    perInstallmentPercent
  );
  return principal * (1 + rate / 100);
}

export function linearInstallmentFromTotal(totalPaid: number, installments: number): number {
  const n = Math.max(1, Math.floor(installments));
  return totalPaid / n;
}
