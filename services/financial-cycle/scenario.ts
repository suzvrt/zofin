import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getCycleSavingsGoal } from '@/services/financial-settings';

export type SpendingScenarioInput = {
  /** Valor extra de despesa planejada (positivo = gasto a mais). */
  extraExpense?: number;
  /** Valor de despesa adiada (reduz obrigações neste ciclo). */
  deferredObligation?: number;
};

export type SpendingScenarioResult = {
  configured: boolean;
  baselineAvailable: number;
  scenarioAvailable: number;
  delta: number;
  message: string;
};

/**
 * Simula impacto de uma despesa extra ou adiamento de obrigação no disponível do ciclo.
 */
export function evaluateSpendingScenario(
  input: SpendingScenarioInput,
  reference = new Date()
): SpendingScenarioResult {
  const dash = getFinancialCycleDashboard(reference);
  const savings = getCycleSavingsGoal();

  if (!dash.configured) {
    return {
      configured: false,
      baselineAvailable: 0,
      scenarioAvailable: 0,
      delta: 0,
      message: 'Configure seu ciclo para simular cenários.',
    };
  }

  const baseline = dash.availableToSpend;
  const extra = input.extraExpense ?? 0;
  const deferred = input.deferredObligation ?? 0;
  const scenario = baseline - extra + deferred;
  const delta = scenario - baseline;

  let message: string;
  if (delta === 0) {
    message = 'Sem alteração no disponível planejado.';
  } else if (delta < 0) {
    message = `O disponível cairia para ${scenario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} (${Math.abs(delta).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} a menos).`;
  } else {
    message = `O disponível subiria para ${scenario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} (+${delta.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}).`;
  }

  if (savings > 0 && scenario < savings) {
    message += ' A meta de poupança do ciclo ficaria em risco.';
  }

  return {
    configured: true,
    baselineAvailable: baseline,
    scenarioAvailable: scenario,
    delta,
    message,
  };
}
