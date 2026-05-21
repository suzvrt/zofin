import { centsToReaisOrNull, textToCents } from '@/utils/currency';

/** @deprecated Prefira estado em centavos + `centsToReais`. Mantido para strings legadas. */
export function parseAmount(raw: string): number | null {
  return centsToReaisOrNull(textToCents(raw));
}

export function parseDay(raw: string): number | null {
  const n = parseInt(raw, 10);
  if (isNaN(n) || n < 1 || n > 31) return null;
  return n;
}

/** Parses DD/MM/YYYY to ISO date string (noon local). */
export function parseDateBr(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;

  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1) return null;

  const lastDay = new Date(year, month, 0).getDate();
  if (day > lastDay) return null;

  return new Date(year, month - 1, day, 12, 0, 0).toISOString();
}
