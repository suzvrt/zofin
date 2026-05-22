import { font } from '@/constants/theme';

/** Altura da linha do dígito — alinhada ao heroValue (font.xxxl). */
export const ROLLING_DIGIT_HEIGHT = Math.round(font.xxxl * 1.15);

export const ROLLING_COUNTER = {
  durationMs: 1200,
  mainPhaseEnd: 0.82,
  preBounceProgress: 0.93,
  bounceOvershoot: 0.07,
  spinsBase: 2,
  /** Atraso por casa: esquerda começa/para antes; direita ainda girando (cascata). */
  staggerMsPerColumn: 50,
} as const;

function easeInOutExpo(t: number): number {
  'worklet';
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.5) {
    return Math.pow(2, 20 * t - 10) / 2;
  }
  return (2 - Math.pow(2, -20 * t + 10)) / 2;
}

export function rollingCounterEasing(t: number): number {
  'worklet';
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const { mainPhaseEnd, preBounceProgress, bounceOvershoot } = ROLLING_COUNTER;

  if (t < mainPhaseEnd) {
    const u = t / mainPhaseEnd;
    return easeInOutExpo(u) * preBounceProgress;
  }

  const u = (t - mainPhaseEnd) / (1 - mainPhaseEnd);
  const approach = preBounceProgress + (1 - preBounceProgress) * u;
  const peak = Math.sin(u * Math.PI) * bounceOvershoot * (1 - u);
  return approach + peak;
}

export function rollingExtraSpins(columnIndex: number, totalDigits: number): number {
  'worklet';
  const fromRight = totalDigits - 1 - columnIndex;
  return Math.max(1, ROLLING_COUNTER.spinsBase - Math.floor(fromRight * 0.5));
}

/** Centena para primeiro, dezena depois, centavos por último. */
export function rollingColumnDelay(columnIndex: number): number {
  'worklet';
  return columnIndex * ROLLING_COUNTER.staggerMsPerColumn;
}
