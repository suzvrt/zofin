import type { ProjectionType } from '@/types/forecasting';

export const PROJECTION_TYPES: ProjectionType[] = [
  'confirmed_future',
  'predicted_future',
  'uncertain_future',
  'recurring_projection',
];

export const PROJECTION_TYPE_LABELS: Record<ProjectionType, string> = {
  confirmed_future: 'Confirmado',
  predicted_future: 'Previsto',
  uncertain_future: 'Incerto',
  recurring_projection: 'Recorrente',
};

export const PROJECTION_TYPE_HINTS: Record<ProjectionType, string> = {
  confirmed_future: 'Ex.: salário CLT, aluguel fixo',
  predicted_future: 'Ex.: freela, trabalho eventual',
  uncertain_future: 'Ex.: bônus, comissão variável',
  recurring_projection: 'Ex.: assinatura, manutenção mensal',
};

/** Peso no saldo projetado pessimista (receitas). Obrigações sempre 100%. */
export const PROJECTION_INCOME_WEIGHT: Record<ProjectionType, number> = {
  confirmed_future: 1,
  predicted_future: 0,
  uncertain_future: 0,
  recurring_projection: 0,
};

export function countsIncomeInPessimisticProjection(type: ProjectionType): boolean {
  return PROJECTION_INCOME_WEIGHT[type] > 0;
}
