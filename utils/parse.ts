export function parseAmount(raw: string): number | null {
  const parsed = parseFloat(raw.replace(',', '.'));
  if (isNaN(parsed) || parsed <= 0) return null;
  return parsed;
}

export function parseDay(raw: string): number | null {
  const n = parseInt(raw, 10);
  if (isNaN(n) || n < 1 || n > 31) return null;
  return n;
}
