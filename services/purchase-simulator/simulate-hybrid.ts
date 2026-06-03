import {
  financedTotalWithStoreRate,
  linearInstallmentFromTotal,
  storeCardTotalRatePercent,
} from './card-fee';
import { buildCashDiscountInsight } from './insights';
import { netYield } from './tax';
import type {
  HybridPaymentBreakdown,
  HybridPaymentInput,
  HybridSimulationResult,
  ScenarioOutcome,
} from './types';
import {
  holdingDaysFor,
  projectBalanceMultiLeg,
  referenceMonthlyRate,
  type PaymentLeg,
} from './yield';

const STRUCTURE_TOLERANCE = 0.02;

export function validateHybridStructure(input: HybridPaymentInput): {
  valid: boolean;
  error: string | null;
} {
  const sum =
    input.downPayment + input.interestFreePrincipal + input.financedPrincipal;
  const diff = Math.abs(sum - input.listPrice);
  if (diff > STRUCTURE_TOLERANCE) {
    return {
      valid: false,
      error: `Entrada + sem juros + com juros (${sum.toFixed(2)}) deve igualar a etiqueta (${input.listPrice.toFixed(2)}).`,
    };
  }
  if (input.downPayment > input.availableCash + STRUCTURE_TOLERANCE) {
    return {
      valid: false,
      error: 'Entrada maior que o disponível em conta.',
    };
  }
  return { valid: true, error: null };
}

export function simulateHybridPurchase(
  input: HybridPaymentInput,
  options?: { includeEntradaInsight?: boolean }
): HybridSimulationResult {
  const validation = validateHybridStructure(input);
  if (!validation.valid) {
    return {
      scenario: emptyHybridScenario(),
      cashDiscount: null,
      entradaInsight: null,
      structureValid: false,
      structureError: validation.error,
    };
  }

  const monthlyRate = referenceMonthlyRate(input.reference, input.cdiAnnual);
  const exempt = input.reference.kind === 'poupanca';

  const nFree = Math.max(1, Math.floor(input.interestFreeInstallments));
  const nFin = Math.max(1, Math.floor(input.financedInstallments));

  const freeInstallment = input.interestFreePrincipal / nFree;
  const totalRate = storeCardTotalRatePercent(
    nFin,
    input.cardFixedPercent,
    input.cardPerInstallmentPercent
  );
  const financedTotal =
    input.financedTotalOverride != null && input.financedTotalOverride > 0
      ? input.financedTotalOverride
      : financedTotalWithStoreRate(
          input.financedPrincipal,
          nFin,
          input.cardFixedPercent,
          input.cardPerInstallmentPercent
        );
  const financedInstallment = linearInstallmentFromTotal(financedTotal, nFin);

  const financedAfterDown = input.interestFreePrincipal + input.financedPrincipal;
  const investedCapital = Math.max(
    0,
    Math.min(input.availableCash, input.listPrice) - input.downPayment
  );

  const legs: PaymentLeg[] = [
    {
      monthlyPayment: freeInstallment,
      months: nFree,
      startMonth: 1,
    },
    {
      monthlyPayment: financedInstallment,
      months: nFin,
      startMonth: 1,
    },
  ];

  const projection = projectBalanceMultiLeg(investedCapital, legs, monthlyRate);
  const holdingMonths = Math.max(nFree, nFin);
  const holdingDays = holdingDaysFor(holdingMonths);
  const net = netYield(projection.grossYield, holdingDays, exempt);

  const totalPaid =
    input.downPayment + input.interestFreePrincipal + financedTotal;

  const breakdown: HybridPaymentBreakdown = {
    downPayment: input.downPayment,
    interestFree: {
      principal: input.interestFreePrincipal,
      installments: nFree,
      installmentValue: freeInstallment,
      totalPaid: input.interestFreePrincipal,
    },
    financed: {
      principal: input.financedPrincipal,
      installments: nFin,
      totalRatePercent: totalRate,
      totalPaid: financedTotal,
      installmentValue: financedInstallment,
    },
  };

  const scenario: ScenarioOutcome = {
    id: 'hibrido',
    applicable: true,
    installmentValue: freeInstallment + financedInstallment,
    totalPaid,
    grossYield: projection.grossYield,
    netYield: net,
    realCost: totalPaid - net,
    monthlyBalances: projection.balances,
    hybridBreakdown: breakdown,
  };

  const cashDiscount = buildCashDiscountInsight(input.listPrice, [scenario], {});

  return {
    scenario,
    cashDiscount,
    entradaInsight: options?.includeEntradaInsight
      ? null
      : null,
    structureValid: true,
    structureError: null,
  };
}

function emptyHybridScenario(): ScenarioOutcome {
  return {
    id: 'hibrido',
    applicable: false,
    installmentValue: 0,
    totalPaid: 0,
    grossYield: 0,
    netYield: 0,
    realCost: 0,
    monthlyBalances: [0],
  };
}

/** Valores do exemplo moto (§3.2 do plano). */
export function motoExampleHybridInput(
  availableCash: number,
  reference: HybridPaymentInput['reference'],
  cdiAnnual: number
): HybridPaymentInput {
  return {
    listPrice: 19990,
    downPayment: 10000,
    interestFreePrincipal: 3000,
    interestFreeInstallments: 3,
    financedPrincipal: 6990,
    financedInstallments: 12,
    cardFixedPercent: 3.5,
    cardPerInstallmentPercent: 1.5,
    reference,
    cdiAnnual,
    availableCash,
  };
}
