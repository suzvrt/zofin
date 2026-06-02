/**
 * IR regressivo sobre rendimentos de renda fixa (CDB).
 * Poupança é isenta e é tratada via flag `exempt`.
 */

/** Alíquota de IR pela tabela regressiva, dado o prazo de aplicação em dias. */
export function regressiveTaxRate(holdingDays: number): number {
  if (holdingDays <= 180) return 0.225;
  if (holdingDays <= 360) return 0.2;
  if (holdingDays <= 720) return 0.175;
  return 0.15;
}

/**
 * Rendimento líquido após IR.
 * `exempt = true` (poupança) devolve o bruto sem desconto.
 */
export function netYield(
  grossYield: number,
  holdingDays: number,
  exempt: boolean
): number {
  if (grossYield <= 0) return 0;
  if (exempt) return grossYield;
  return grossYield * (1 - regressiveTaxRate(holdingDays));
}
