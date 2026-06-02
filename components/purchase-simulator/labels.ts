import { colors } from '@/constants/theme';
import type { ScenarioId } from '@/services/purchase-simulator';

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  a_vista: 'À vista',
  parcelado_sem_juros: 'Parcelado sem juros',
  parcelado_com_juros: 'Parcelado com juros',
};

export const SCENARIO_SHORT_LABELS: Record<ScenarioId, string> = {
  a_vista: 'À vista',
  parcelado_sem_juros: 'Sem juros',
  parcelado_com_juros: 'Com juros',
};

/** Cor de identidade de cada cenário nos gráficos. */
export const SCENARIO_COLORS: Record<ScenarioId, string> = {
  a_vista: colors.info,
  parcelado_sem_juros: colors.income,
  parcelado_com_juros: colors.warning,
};
