import { getCycleBudgetSnapshot } from '@/services/salary-cycle';
import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getCycleSavingsGoal } from '@/services/financial-settings';

export type PlanNudgeKind =
  | 'cycle_start'
  | 'pace_high'
  | 'over_budget'
  | 'cycle_end_soon'
  | 'savings_at_risk';

export type PlanNudge = {
  kind: PlanNudgeKind;
  title: string;
  body: string;
};

const NUDGE_PRIORITY: PlanNudgeKind[] = [
  'over_budget',
  'savings_at_risk',
  'pace_high',
  'cycle_end_soon',
  'cycle_start',
];

/**
 * Avalia alertas contextuais e devolve todos (ordenados por prioridade).
 */
export function evaluatePlanNudges(reference = new Date()): PlanNudge[] {
  const dash = getFinancialCycleDashboard(reference);
  const snapshot = getCycleBudgetSnapshot(reference);
  const nudges: PlanNudge[] = [];

  if (!dash.configured || !dash.cycle || !snapshot) return nudges;

  if (snapshot.daysElapsed <= 2) {
    nudges.push({
      kind: 'cycle_start',
      title: 'Comece o ciclo',
      body: 'Confirme receita, obrigações deste período e quanto quer reservar para poupança.',
    });
  }

  if (snapshot.paceStatus === 'over_budget') {
    nudges.push({
      kind: 'over_budget',
      title: 'Orçamento variável estourado',
      body: 'Você já passou do teto de gastos planejado para este ciclo. Veja o ritmo para se reorganizar.',
    });
  } else if (snapshot.paceStatus === 'above_pace') {
    nudges.push({
      kind: 'pace_high',
      title: 'Gastando mais rápido que o ideal',
      body: 'Seu ritmo diário está acima do sugerido. Ainda dá tempo de ajustar antes do fim do ciclo.',
    });
  }

  if (dash.cycle.daysRemaining <= 2) {
    nudges.push({
      kind: 'cycle_end_soon',
      title: 'Ciclo termina em breve',
      body: 'Confira a previsão de fechamento e prepare o próximo ciclo.',
    });
  }

  const savings = getCycleSavingsGoal();
  if (
    savings > 0 &&
    dash.availableToSpend < savings * 0.5 &&
    dash.availableToSpend >= 0
  ) {
    nudges.push({
      kind: 'savings_at_risk',
      title: 'Poupança do ciclo em risco',
      body: 'O disponível para gastar está baixo em relação ao valor que você reservou para guardar.',
    });
  }

  return NUDGE_PRIORITY.flatMap((kind) =>
    nudges.filter((n) => n.kind === kind)
  );
}

/**
 * Um único alerta na home — o de maior prioridade entre os elegíveis:
 * estouro do orçamento, poupança em risco, ritmo alto, fim do ciclo, início do ciclo.
 */
export function getPrimaryPlanNudge(reference = new Date()): PlanNudge | null {
  const ordered = evaluatePlanNudges(reference);
  return ordered[0] ?? null;
}
