/** Posição do rótulo no meio do anel do donut (mesma convenção do gifted-charts: topo = 0°, sentido horário). */

export type DonutSliceLabel = {
  key: string;
  text: string;
  x: number;
  y: number;
};

const MIN_PERCENT_TO_SHOW = 0.06;

/**
 * Calcula o centro angular de cada fatia e projeta no raio médio do anel.
 * @param values valores por fatia (mesma ordem do gráfico)
 * @param centerX centro do gráfico em px
 * @param centerY centro do gráfico em px
 * @param midRadius raio médio entre inner e outer (px)
 */
export function computeDonutSliceLabels(
  items: { key: string; value: number; percent: number }[],
  centerX: number,
  centerY: number,
  midRadius: number,
  initialAngle = 0
): DonutSliceLabel[] {
  const total = items.reduce((s, i) => s + i.value, 0);
  if (total <= 0) return [];

  let startFraction = 0;
  const labels: DonutSliceLabel[] = [];

  for (const item of items) {
    const fraction = item.value / total;
    const midFraction = startFraction + fraction / 2;
    startFraction += fraction;

    if (item.percent < MIN_PERCENT_TO_SHOW) continue;

    const theta = 2 * Math.PI * midFraction + initialAngle;
    const x = centerX + midRadius * Math.sin(theta);
    const y = centerY - midRadius * Math.cos(theta);

    labels.push({
      key: item.key,
      text: `${Math.round(item.percent * 100)}%`,
      x,
      y,
    });
  }

  return labels;
}
