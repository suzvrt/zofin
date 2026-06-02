import { parseBrCurrency } from '@/imports/csv-parsers/parse-br-currency';
import type { StatementEntryKind } from '@/imports/statement-import/types';
import { parseItauInstallmentLabel } from '@/imports/statement-parsers/itau/itau-installment';

export type ParsedItauLine = {
  purchaseDate: string;
  description: string;
  amount: number;
  currentInstallment: number;
  totalInstallments: number;
  entryKind: StatementEntryKind;
};

const DATE_PREFIX_RE = /^(\d{2}\/\d{2})\s+(.+)$/;
const AMOUNT_SUFFIX_RE = /(-?[\d.]+,\d{2})$/;
const BRL_AUX_RE = /\d+[,.]\d+\s+BRL/i;
const MCC_LINE_RE = /^[A-ZÁÉÍÓÚÃÕÇ\s]+\s*\.\s*[A-Z]/;

/** Infere ano a partir do vencimento da fatura. */
export function parseItauShortDate(
  dayMonth: string,
  vencimento: Date | null
): string | null {
  const m = dayMonth.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  if (day < 1 || day > 31 || month < 1 || month > 12) return null;

  const ref = vencimento ?? new Date();
  let year = ref.getFullYear();
  const refMonth = ref.getMonth() + 1;
  if (month > refMonth) {
    year -= 1;
  }

  const lastDay = new Date(year, month, 0).getDate();
  if (day > lastDay) return null;

  return new Date(year, month - 1, day, 12, 0, 0).toISOString();
}

export function isMccCategoryLine(line: string): boolean {
  const t = line.trim();
  if (!MCC_LINE_RE.test(t)) return false;
  if (DATE_PREFIX_RE.test(t)) return false;
  return true;
}

export function parseIofLine(
  line: string,
  vencimento: Date | null,
  lineNumber: number
): ParsedItauLine | null {
  const match = line.match(/Repasse de IOF em R\$\s*(-?[\d.]+,\d{2})/i);
  if (!match?.[1]) return null;
  const amount = parseBrCurrency(match[1]);
  if (amount == null || amount <= 0) return null;

  const ref = vencimento ?? new Date();
  return {
    purchaseDate: new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate(),
      12,
      0,
      0
    ).toISOString(),
    description: 'IOF — repasse internacional',
    amount,
    currentInstallment: 1,
    totalInstallments: 1,
    entryKind: 'iof',
  };
}

export function parseFeeLine(
  line: string,
  vencimento: Date | null
): ParsedItauLine | null {
  const amountMatch = line.match(/(-?[\d.]+,\d{2})\s*$/);
  if (!amountMatch?.[1]) return null;
  const amount = parseBrCurrency(amountMatch[1]);
  if (amount == null || amount <= 0) return null;

  const label = line.slice(0, -amountMatch[1].length).trim();
  if (!label || /%\s*0[,.]00/.test(line)) return null;
  if (/juros|multa|iof de financiamento|rotativo|mora/i.test(label) === false) {
    return null;
  }

  const ref = vencimento ?? new Date();
  return {
    purchaseDate: new Date(
      ref.getFullYear(),
      ref.getMonth(),
      ref.getDate(),
      12,
      0,
      0
    ).toISOString(),
    description: `Encargo — ${label}`,
    amount,
    currentInstallment: 1,
    totalInstallments: 1,
    entryKind: 'fee',
  };
}

export function parseTransactionLine(
  line: string,
  vencimento: Date | null,
  entryKind: StatementEntryKind
): ParsedItauLine | null {
  const trimmed = line.trim();
  if (!trimmed || BRL_AUX_RE.test(trimmed) || isMccCategoryLine(trimmed)) {
    return null;
  }

  const prefix = trimmed.match(DATE_PREFIX_RE);
  if (!prefix) return null;

  const datePart = prefix[1];
  let rest = prefix[2].trim();

  const amountMatch = rest.match(AMOUNT_SUFFIX_RE);
  if (!amountMatch?.[1]) return null;

  let amount = parseBrCurrency(amountMatch[1]);
  if (amount == null) return null;

  rest = rest.slice(0, rest.length - amountMatch[1].length).trim();

  if (/^PAGAMENTO\b/i.test(rest)) {
    amount = -Math.abs(amount);
    const purchaseDate = parseItauShortDate(datePart, vencimento);
    if (!purchaseDate) return null;
    return {
      purchaseDate,
      description: 'Pagamento de fatura',
      amount,
      currentInstallment: 1,
      totalInstallments: 1,
      entryKind: 'payment',
    };
  }

  let currentInstallment = 1;
  let totalInstallments = 1;
  const instMatch = rest.match(/\s(\d{1,2}\/\d{1,2})$/);
  if (instMatch) {
    const parts = parseItauInstallmentLabel(instMatch[1]);
    currentInstallment = parts.currentInstallment;
    totalInstallments = parts.totalInstallments;
    rest = rest.slice(0, -instMatch[0].length).trim();
  }

  if (!rest) return null;

  const purchaseDate = parseItauShortDate(datePart, vencimento);
  if (!purchaseDate) return null;

  // Seção "Pagamentos" colada no PDF pode englobar compras; só PAGAMENTO é pagamento.
  const resolvedKind: StatementEntryKind =
    entryKind === 'payment' ? 'purchase' : entryKind;

  return {
    purchaseDate,
    description: rest,
    amount,
    currentInstallment,
    totalInstallments,
    entryKind: resolvedKind,
  };
}

export function lineSignature(line: ParsedItauLine): string {
  return [
    line.description.toLowerCase(),
    line.amount.toFixed(2),
    line.currentInstallment,
    line.totalInstallments,
  ].join('|');
}
