import { centsToReaisOrNull, textToCents } from '@/utils/currency';

/** Converte valor no padrão brasileiro (ex.: R$ 420,61) para reais. */
export function parseBrCurrency(raw: string): number | null {
  const cents = textToCents(raw);
  return centsToReaisOrNull(cents);
}
