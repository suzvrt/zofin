import type { ItauStatementMetadata } from '@/imports/statement-import/types';
import { getCompetenceForStatementDueDate } from '@/utils/billing';
import { parseBrCurrency } from '@/imports/csv-parsers/parse-br-currency';
import { parseDateBr } from '@/utils/parse';

const VENCIMENTO_RE = /Vencimento:\s*(\d{2}\/\d{2}\/\d{4})/i;
const TOTAL_LANCAMENTOS_RE =
  /Total dos lan[cç]amentos atuais\s+(-?[\d.]+,\d{2})/i;
const TOTAL_PAGAMENTOS_RE = /Total dos pagamentos\s+(-?[\d.]+,\d{2})/i;
const TOTAL_FATURA_RE =
  /(?:O total da sua fatura [eé]:|Total desta fatura)\s*(?:R\$\s*)?(-?[\d.]+,\d{2})/i;
const SUBTOTAL_CARTAO_RE = /Lan[cç]amentos no cart[aã]o(?:\s*\([^)]*\))?\s+(-?[\d.]+,\d{2})/i;
const SUBTOTAL_INTER_RE =
  /Total lan[cç]amentos inter\.?\s+em R\$\s*(-?[\d.]+,\d{2})/i;

function extractCurrencyAfter(
  text: string,
  pattern: RegExp
): number | null {
  const match = text.match(pattern);
  if (!match?.[1]) return null;
  return parseBrCurrency(match[1]);
}

export function extractItauMetadata(
  text: string,
  dueDay?: number
): ItauStatementMetadata {
  const vencimentoRaw = text.match(VENCIMENTO_RE)?.[1] ?? null;
  const vencimentoIso = vencimentoRaw ? parseDateBr(vencimentoRaw) : null;

  let suggestedCompetence: string | null = null;
  if (vencimentoIso && dueDay != null && dueDay >= 1) {
    suggestedCompetence = getCompetenceForStatementDueDate(
      new Date(vencimentoIso),
      dueDay
    );
  } else if (vencimentoIso) {
    const d = new Date(vencimentoIso);
    suggestedCompetence = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  return {
    vencimento: vencimentoIso,
    suggestedCompetence,
    totalLancamentosAtuais: extractCurrencyAfter(text, TOTAL_LANCAMENTOS_RE),
    totalPagamentos: extractCurrencyAfter(text, TOTAL_PAGAMENTOS_RE),
    totalDestaFatura: extractCurrencyAfter(text, TOTAL_FATURA_RE),
    subtotalCartao: extractCurrencyAfter(text, SUBTOTAL_CARTAO_RE),
    subtotalInternacional: extractCurrencyAfter(text, SUBTOTAL_INTER_RE),
    coverageRatio: null,
    paymentCoverageRatio: null,
  };
}

export const COVERAGE_THRESHOLD = 0.95;

export function appendCoverageWarnings(
  metadata: ItauStatementMetadata,
  somaPositivos: number,
  somaPagamentos: number,
  warnings: string[]
): ItauStatementMetadata {
  const next = { ...metadata };

  if (metadata.totalLancamentosAtuais != null && metadata.totalLancamentosAtuais > 0) {
    next.coverageRatio = somaPositivos / metadata.totalLancamentosAtuais;
    if (next.coverageRatio < COVERAGE_THRESHOLD) {
      const pct = Math.round(next.coverageRatio * 100);
      warnings.push(
        `Cobertura de lançamentos: identificamos R$ ${somaPositivos.toFixed(2)} de R$ ${metadata.totalLancamentosAtuais.toFixed(2)} (${pct}%). Revise a lista antes de importar.`
      );
    }
  }

  if (metadata.totalPagamentos != null && metadata.totalPagamentos !== 0) {
    const ref = Math.abs(metadata.totalPagamentos);
    const got = Math.abs(somaPagamentos);
    next.paymentCoverageRatio = ref > 0 ? got / ref : null;
    if (next.paymentCoverageRatio != null && next.paymentCoverageRatio < COVERAGE_THRESHOLD) {
      const pct = Math.round(next.paymentCoverageRatio * 100);
      warnings.push(
        `Cobertura de pagamentos: identificamos R$ ${got.toFixed(2)} de R$ ${ref.toFixed(2)} (${pct}%).`
      );
    }
  }

  return next;
}

export function buildCoverageWarning(metadata: ItauStatementMetadata): string | undefined {
  if (metadata.coverageRatio != null && metadata.coverageRatio < COVERAGE_THRESHOLD) {
    const pct = Math.round(metadata.coverageRatio * 100);
    return `Identificamos cerca de ${pct}% dos lançamentos atuais da fatura. Confira itens faltantes.`;
  }
  return undefined;
}
