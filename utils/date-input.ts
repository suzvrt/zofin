import { isoToDateBr } from '@/utils/format';
import { parseDateBr } from '@/utils/parse';

/** Máscara DD/MM/AAAA enquanto o usuário digita. */
export function maskDateBrInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Máscara MM/AAAA (ex.: competência). */
export function maskMonthYearInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 6);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Converte ISO para texto BR do campo. */
export function isoToDateInput(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return isoToDateBr(iso);
}

/** Texto BR completo → ISO (meio-dia local) ou null. */
export function dateInputToIso(br: string): string | null {
  return parseDateBr(br);
}

/** MM/AAAA → ISO do primeiro dia do mês ou null. */
export function parseMonthYearBr(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2})\/(\d{4})$/);
  if (!match) return null;

  const month = parseInt(match[1], 10);
  const year = parseInt(match[2], 10);
  if (month < 1 || month > 12) return null;

  return new Date(year, month - 1, 1, 12, 0, 0).toISOString();
}

export function monthYearToIso(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${month}/${year}`;
}

export function todayIso(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0).toISOString();
}

/** ISO → Date para o picker nativo. */
export function isoToPickerDate(iso: string): Date {
  const parsed = new Date(iso);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  return new Date();
}
