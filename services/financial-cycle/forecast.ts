import { getCycleBudgetSnapshot } from '@/services/salary-cycle/cycle-budget';
import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getCycleSavingsGoal } from '@/services/financial-settings';

export type CycleForecast = {
  configured: boolean;
  /** Saldo do envelope variável ao fim do ciclo se mantiver o ritmo atual. */
  projectedSurplus: number;
  savingsGoal: number;
  projectedSavings: number;
  onTrackForSavings: boolean;
  message: string;
};

export function getCycleForecast(reference = new Date()): CycleForecast {
  const dash = getFinancialCycleDashboard(reference);
  const snapshot = getCycleBudgetSnapshot(reference);
  const savingsGoal = getCycleSavingsGoal();

  if (!dash.configured || !dash.cycle || !snapshot) {
    return {
      configured: false,
      projectedSurplus: 0,
      savingsGoal,
      projectedSavings: 0,
      onTrackForSavings: false,
      message: 'Configure seu ciclo para ver a previsão.',
    };
  }

  const daysRemaining = Math.max(1, snapshot.daysRemaining);
  const daysElapsed = Math.max(0, snapshot.daysElapsed);

  /** Teto variável menos o que já foi gasto — base do envelope, não o disponível em caixa. */
  const envelopeRemaining = Math.max(
    0,
    snapshot.variableBudgetTotal - snapshot.spentThisMonth
  );

  const dailyBurn =
    daysElapsed > 0 ? snapshot.spentThisMonth / daysElapsed : 0;
  const projectedRemainingSpend = dailyBurn * daysRemaining;
  const projectedSurplus = envelopeRemaining - projectedRemainingSpend;

  const projectedSavings = Math.max(0, projectedSurplus);
  const onTrackForSavings =
    savingsGoal <= 0 || projectedSavings >= savingsGoal * 0.9;

  let message: string;
  if (daysElapsed === 0 && snapshot.spentThisMonth === 0) {
    message = `Você ainda tem ${formatApprox(envelopeRemaining)} no orçamento variável deste ciclo.`;
  } else if (projectedSurplus >= 0) {
    message =
      savingsGoal > 0 && onTrackForSavings
        ? `Se mantiver este ritmo, deve sobrar cerca de ${formatApprox(projectedSavings)} para poupança no ciclo.`
        : `Se mantiver este ritmo, deve sobrar cerca de ${formatApprox(projectedSurplus)} no orçamento variável.`;
  } else {
    message = `Se mantiver este ritmo, o orçamento variável fica cerca de ${formatApprox(Math.abs(projectedSurplus))} abaixo do plano.`;
  }

  return {
    configured: true,
    projectedSurplus,
    savingsGoal,
    projectedSavings,
    onTrackForSavings,
    message,
  };
}

function formatApprox(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}
