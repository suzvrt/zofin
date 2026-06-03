import type { ThemeColors } from '@/constants/theme';
import type { ScenarioId } from '@/services/purchase-simulator';

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  a_vista: 'À vista',
  parcelado_sem_juros: 'Parcelado sem juros',
  parcelado_com_juros: 'Parcelado com juros',
  hibrido: 'Entrada + parcelas',
};

export const SCENARIO_SHORT_LABELS: Record<ScenarioId, string> = {
  a_vista: 'À vista',
  parcelado_sem_juros: 'Sem juros',
  parcelado_com_juros: 'Com juros',
  hibrido: 'Híbrido',
};

/** Cores por cenário — sempre derivar do tema ativo (`useTheme().colors`). */
export function getScenarioColors(c: ThemeColors): Record<ScenarioId, string> {
  return {
    a_vista: c.info,
    parcelado_sem_juros: c.income,
    parcelado_com_juros: c.warning,
    hibrido: c.primaryEmphasis,
  };
}
