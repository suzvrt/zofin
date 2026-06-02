import type { CsvParser } from '@/imports/csv-parsers/types';
import { parseBrCurrency } from '@/imports/csv-parsers/parse-br-currency';
import { parseInstallmentLabel } from '@/imports/csv-parsers/parse-installment';
import { isStatementPaymentDescription } from '@/imports/statement-import/payment-detection';
import type { ParsedStatementEntry, ParseStatementResult } from '@/imports/statement-import/types';
import { parseDateBr } from '@/utils/parse';

const XP_HEADER_FULL = 'data;estabelecimento;portador;valor;parcela';
const XP_HEADER_SHORT = 'data;estabelecimento;valor;parcela';

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function splitCsvLine(line: string): string[] {
  return line.split(';').map((cell) => cell.trim());
}

function isHeaderLine(cells: string[]): boolean {
  if (cells.length < 4) return false;
  const key = cells
    .slice(0, 5)
    .map((c) => c.toLowerCase())
    .join(';');
  return (
    key === XP_HEADER_FULL ||
    key === XP_HEADER_SHORT ||
    key.startsWith('data;estabelecimento')
  );
}

/** Ignora Portador — suporta CSV com ou sem a coluna. */
function extractXpFields(cells: string[]): {
  dateRaw: string;
  descriptionRaw: string;
  amountRaw: string;
  installmentRaw: string | undefined;
} | null {
  if (cells.length < 4) return null;

  const dateRaw = cells[0];
  const descriptionRaw = cells[1];

  if (cells.length >= 5) {
    return {
      dateRaw,
      descriptionRaw,
      amountRaw: cells[3],
      installmentRaw: cells[4],
    };
  }

  return {
    dateRaw,
    descriptionRaw,
    amountRaw: cells[2],
    installmentRaw: cells[3],
  };
}

function parseXpRow(line: string, lineNumber: number): ParsedStatementEntry | null {
  const cells = splitCsvLine(line);
  if (isHeaderLine(cells)) return null;

  const fields = extractXpFields(cells);
  if (!fields) return null;

  const { dateRaw, descriptionRaw, amountRaw, installmentRaw } = fields;
  if (!dateRaw || !descriptionRaw || !amountRaw) return null;

  const purchaseDate = parseDateBr(dateRaw);
  if (!purchaseDate) return null;

  const amount = parseBrCurrency(amountRaw);
  if (amount == null || amount === 0) return null;

  const description = descriptionRaw.trim();
  if (!description) return null;

  const { currentInstallment, totalInstallments } = parseInstallmentLabel(installmentRaw);

  if (isStatementPaymentDescription(description)) {
    return {
      lineNumber,
      purchaseDate,
      description,
      amount,
      currentInstallment: 1,
      totalInstallments: 1,
      entryKind: 'payment',
    };
  }

  if (amount <= 0) return null;

  return {
    lineNumber,
    purchaseDate,
    description,
    amount,
    currentInstallment,
    totalInstallments,
  };
}

export function parseXpCsv(rawCsv: string): ParseStatementResult {
  const text = stripBom(rawCsv).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = text.split('\n');
  const entries: ParsedStatementEntry[] = [];
  let skippedLines = 0;
  const warnings: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parsed = parseXpRow(line, i + 1);
    if (!parsed) {
      skippedLines += 1;
      continue;
    }
    entries.push(parsed);
  }

  if (entries.length === 0) {
    warnings.push(
      'Nenhuma transação válida encontrada. Verifique se o arquivo é um CSV da XP com colunas Data, Estabelecimento, Valor e Parcela (separador ;).'
    );
  }

  return {
    bankId: 'xp',
    entries,
    skippedLines,
    warnings,
  };
}

export const xpCsvParser: CsvParser = {
  id: 'xp',
  label: 'XP Investimentos',
  parse: parseXpCsv,
};
