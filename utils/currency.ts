/** Máximo de dígitos no campo (centavos) — evita overflow em parseInt. */
export const MAX_CURRENCY_DIGITS = 12;

const MAX_CENTS_VALUE = 10 ** MAX_CURRENCY_DIGITS - 1;

/** Converte valor em reais (número do domínio/DB) para centavos inteiros. */
export function currencyToCents(reais: number): number {
  if (!Number.isFinite(reais)) return 0;
  return Math.round(reais * 100);
}

/** Alias semântico de `currencyToCents`. */
export function reaisToCents(reais: number): number {
  return currencyToCents(reais);
}

/** Converte centavos inteiros para reais (persistência e cálculos). */
export function centsToReais(cents: number): number {
  return cents / 100;
}

/** Alias semântico de `centsToReais`. */
export function centsToCurrency(cents: number): number {
  return centsToReais(cents);
}

/** Centavos → buffer de dígitos para o TextInput invisível (vazio quando 0). */
export function centsToDigits(cents: number): string {
  if (cents <= 0) return '';
  return String(cents);
}

/** Extrai apenas dígitos de uma string (sem regex). */
export function extractDigits(text: string): string {
  let digits = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 48 && code <= 57) digits += text[i];
  }
  return digits;
}

/** Remove zeros à esquerda do buffer (ex.: "0123" → "123", "0" → ""). */
export function normalizeDigitBuffer(digits: string): string {
  if (!digits) return '';
  let start = 0;
  while (start < digits.length && digits.charCodeAt(start) === 48) {
    start++;
  }
  return start >= digits.length ? '' : digits.slice(start);
}

/** Dígitos digitados → centavos (entrada estilo app bancário). */
export function digitsToCents(digits: string): number {
  if (!digits) return 0;
  if (digits.length > MAX_CURRENCY_DIGITS) {
    digits = digits.slice(0, MAX_CURRENCY_DIGITS);
  }
  const parsed = parseInt(digits, 10);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(parsed, MAX_CENTS_VALUE);
}

/** Texto do input → centavos. */
export function textToCents(text: string): number {
  return digitsToCents(normalizeDigitBuffer(extractDigits(text)));
}

/** Formata buffer de dígitos para exibição (sem R$). Sempre retorna "0,00" se vazio. */
export function formatDigitsAmount(digits: string): string {
  if (!digits) return '0,00';
  return formatCentsAmount(digitsToCents(digits));
}

/** Formata centavos para exibição (sem prefixo R$). Vazio quando 0 — use `formatDigitsAmount` na UI. */
export function formatCentsAmount(cents: number): string {
  if (cents <= 0) return '';

  const intPart = Math.floor(cents / 100);
  const dec = cents % 100;
  const decStr = dec < 10 ? `0${dec}` : String(dec);
  return `${formatThousands(intPart)},${decStr}`;
}

/** @deprecated Use `formatDigitsAmount` / `formatCentsAmount`. */
export function formatCentsInput(cents: number): string {
  return formatCentsAmount(cents);
}

function formatThousands(n: number): string {
  const s = String(n);
  const len = s.length;
  if (len <= 3) return s;

  const firstGroupLen = len % 3 || 3;
  let out = s.slice(0, firstGroupLen);
  for (let i = firstGroupLen; i < len; i += 3) {
    out += `.${s.slice(i, i + 3)}`;
  }
  return out;
}

/** Centavos → reais positivos, ou null se vazio/inválido (validação legada). */
export function centsToReaisOrNull(cents: number): number | null {
  if (cents <= 0) return null;
  return centsToReais(cents);
}

/** Mensagem de erro padrão para campos monetários obrigatórios. */
export function requiredAmountCentsError(cents: number): string | undefined {
  if (cents > 0) return undefined;
  return 'Campo obrigatório';
}

/** Mensagem quando valor é obrigatório e deve ser > 0. */
export function positiveAmountCentsError(cents: number): string | undefined {
  if (cents > 0) return undefined;
  return 'Informe um valor válido';
}
