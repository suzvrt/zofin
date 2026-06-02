import type {
  ParsedStatementEntry,
  ParseStatementResult,
} from '@/imports/statement-import/types';
import {
  appendCoverageWarnings,
  extractItauMetadata,
} from '@/imports/statement-parsers/itau/itau-metadata';
import { scanTransactionsFromBlob } from '@/imports/statement-parsers/itau/itau-blob-scan';
import {
  lineSignature,
  parseFeeLine,
  parseIofLine,
  parseTransactionLine,
  type ParsedItauLine,
} from '@/imports/statement-parsers/itau/itau-line-parser';
import { normalizeItauExtractedText } from '@/imports/statement-parsers/itau/itau-text-normalize';

type Section =
  | 'idle'
  | 'payments'
  | 'purchases_br'
  | 'international'
  | 'fees'
  | 'future_installments'
  | 'skip';

function normalizeItauText(raw: string): string {
  return normalizeItauExtractedText(raw);
}

function matchesAnchor(line: string, anchor: string): boolean {
  return line.toLowerCase().includes(anchor.toLowerCase());
}

function collectFutureExcludeSignatures(text: string): Set<string> {
  const lines = text.split('\n');
  const exclude = new Set<string>();
  let inFuture = false;
  const vencimento = extractItauMetadata(text).vencimento;
  const vencDate = vencimento ? new Date(vencimento) : null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (matchesAnchor(line, 'Compras parceladas - próximas faturas')) {
      inFuture = true;
      continue;
    }

    if (inFuture) {
      if (
        matchesAnchor(line, 'Limites de crédito') ||
        matchesAnchor(line, 'Próxima fatura') ||
        (matchesAnchor(line, 'Total para próximas') && !line.match(/^\d{2}\/\d{2}/))
      ) {
        if (!line.match(/^\d{2}\/\d{2}/)) {
          inFuture = false;
        }
      }
      const parsed = parseTransactionLine(line, vencDate, 'purchase');
      if (parsed) {
        exclude.add(lineSignature(parsed));
      }
    }
  }

  return exclude;
}

function shouldLeaveSection(line: string, section: Section): boolean {
  if (section === 'payments' && matchesAnchor(line, 'Lançamentos: compras')) {
    return true;
  }
  if (
    section === 'purchases_br' &&
    (matchesAnchor(line, 'Lançamentos internacionais') ||
      matchesAnchor(line, 'Lançamentos no cartão'))
  ) {
    return true;
  }
  if (
    section === 'international' &&
    (matchesAnchor(line, 'Total dos lançamentos atuais') ||
      matchesAnchor(line, 'Compras parceladas'))
  ) {
    return true;
  }
  if (section === 'fees' && matchesAnchor(line, 'Novo teto de juros')) {
    return true;
  }
  return false;
}

function resolveSection(line: string, current: Section): Section {
  // Compras antes de pagamentos: linha colada pelo pdf.js pode conter os dois rótulos.
  if (matchesAnchor(line, 'Lançamentos: compras e saques')) return 'purchases_br';
  if (matchesAnchor(line, 'Lançamentos internacionais')) return 'international';
  if (matchesAnchor(line, 'Pagamentos efetuados')) return 'payments';
  if (matchesAnchor(line, 'Encargos cobrados nesta fatura')) return 'fees';
  if (matchesAnchor(line, 'Compras parceladas - próximas faturas')) {
    return 'future_installments';
  }
  if (
    matchesAnchor(line, 'Total dos lançamentos atuais') ||
    matchesAnchor(line, 'Limites de crédito')
  ) {
    return 'skip';
  }
  return current;
}

function entryKindForSection(section: Section): ParsedItauLine['entryKind'] | null {
  switch (section) {
    case 'payments':
      return 'payment';
    case 'purchases_br':
      return 'purchase';
    case 'international':
      return 'international';
    default:
      return null;
  }
}

/** Mesma compra parcelada em seção futura — mantém menor número de parcela. */
function dedupeFutureInstallmentEntries(
  items: ParsedStatementEntry[]
): ParsedStatementEntry[] {
  const groups = new Map<string, ParsedStatementEntry[]>();

  for (const item of items) {
    if (item.entryKind !== 'purchase' && item.entryKind !== 'international') {
      continue;
    }
    const key = `${item.description.toLowerCase().replace(/\W+/g, '')}|${item.amount.toFixed(2)}`;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  const drop = new Set<ParsedStatementEntry>();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort(
      (a, b) => a.currentInstallment - b.currentInstallment
    );
    for (let i = 1; i < sorted.length; i++) {
      drop.add(sorted[i]);
    }
  }

  return items.filter((e) => !drop.has(e));
}

function toEntry(parsed: ParsedItauLine, lineNumber: number): ParsedStatementEntry {
  let entryKind = parsed.entryKind;
  if (entryKind === 'payment' && parsed.amount > 0) {
    entryKind = 'purchase';
  }
  return {
    lineNumber,
    purchaseDate: parsed.purchaseDate,
    description: parsed.description,
    amount: parsed.amount,
    currentInstallment: parsed.currentInstallment,
    totalInstallments: parsed.totalInstallments,
    entryKind,
  };
}

export function parseItauStatementText(
  rawText: string,
  options?: { dueDay?: number }
): ParseStatementResult {
  const text = normalizeItauText(rawText);
  const lines = text.split('\n');
  const warnings: string[] = [];
  const futureExclude = collectFutureExcludeSignatures(text);

  const metadata = extractItauMetadata(text, options?.dueDay);
  const vencDate = metadata.vencimento ? new Date(metadata.vencimento) : null;

  const entries: ParsedStatementEntry[] = [];
  const seen = new Set<string>();
  let skippedLines = 0;
  let section: Section = 'idle';

  function tryAdd(parsed: ParsedItauLine | null, lineNumber: number) {
    if (!parsed) {
      skippedLines += 1;
      return;
    }
    const sig = lineSignature(parsed);
    if (futureExclude.has(sig)) return;
    if (seen.has(sig)) return;
    seen.add(sig);
    entries.push(toEntry(parsed, lineNumber));
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const lineNumber = i + 1;

    if (shouldLeaveSection(line, section)) {
      if (matchesAnchor(line, 'Lançamentos: compras')) {
        section = 'purchases_br';
      } else if (matchesAnchor(line, 'Lançamentos internacionais')) {
        section = 'international';
      } else {
        section = resolveSection(line, section);
      }
    }

    const nextSection = resolveSection(line, section);
    if (nextSection !== section) {
      section = nextSection;
      if (
        section === 'skip' ||
        section === 'future_installments' ||
        matchesAnchor(line, 'DATA ESTABELECIMENTO')
      ) {
        continue;
      }
    }

    if (section === 'future_installments' || section === 'skip') {
      continue;
    }

    const iof = parseIofLine(line, vencDate, lineNumber);
    if (iof) {
      tryAdd(iof, lineNumber);
      continue;
    }

    if (section === 'fees') {
      tryAdd(parseFeeLine(line, vencDate), lineNumber);
      continue;
    }

    const kind = entryKindForSection(section);
    if (kind) {
      tryAdd(parseTransactionLine(line, vencDate, kind), lineNumber);
      continue;
    }

    if (section === 'idle') {
      const orphanKind: ParsedItauLine['entryKind'] = matchesAnchor(
        line,
        'PAGAMENTO'
      )
        ? 'payment'
        : 'purchase';
      const orphan = parseTransactionLine(line, vencDate, orphanKind);
      if (orphan) {
        tryAdd(orphan, lineNumber);
        continue;
      }
    }

    if (
      !matchesAnchor(line, 'DATA ') &&
      !matchesAnchor(line, 'JOÃO') &&
      !/^\d+$/.test(line)
    ) {
      skippedLines += 1;
    }
  }

  let deduped = dedupeFutureInstallmentEntries(entries);

  const somaLineBased = deduped
    .filter((e) => e.entryKind !== 'payment' && e.amount > 0)
    .reduce((s, e) => s + e.amount, 0);

  const refTotal = metadata.totalLancamentosAtuais ?? 0;
  const needsBlobScan =
    deduped.length === 0 ||
    (refTotal > 0 && somaLineBased / refTotal < 0.5);

  if (needsBlobScan) {
    const blobLines = scanTransactionsFromBlob(text, vencDate, futureExclude);
    const mergeSeen = new Set<string>();
    const combined: ParsedStatementEntry[] = [];

    const sigIndex = new Map<string, number>();

    for (const e of deduped) {
      const sig = lineSignature({
        description: e.description,
        amount: e.amount,
        currentInstallment: e.currentInstallment,
        totalInstallments: e.totalInstallments,
        entryKind: e.entryKind ?? 'purchase',
        purchaseDate: e.purchaseDate,
      });
      if (mergeSeen.has(sig)) continue;
      mergeSeen.add(sig);
      sigIndex.set(sig, combined.length);
      combined.push(e);
    }

    for (const parsed of blobLines) {
      const sig = lineSignature(parsed);
      if (futureExclude.has(sig)) continue;

      const existingIdx = sigIndex.get(sig);
      if (existingIdx != null) {
        const existing = combined[existingIdx];
        const blobEntry = toEntry(parsed, existing.lineNumber);
        if (
          existing.entryKind === 'payment' &&
          existing.amount > 0 &&
          blobEntry.entryKind !== 'payment'
        ) {
          combined[existingIdx] = blobEntry;
        }
        continue;
      }

      mergeSeen.add(sig);
      const entry = toEntry(parsed, combined.length + 1);
      sigIndex.set(sig, combined.length);
      combined.push(entry);
    }

    const beforeCount = deduped.length;
    deduped = dedupeFutureInstallmentEntries(combined);
    if (deduped.length > beforeCount) {
      warnings.push(
        'Alguns lançamentos foram recuperados por varredura no texto do PDF (layout compacto).'
      );
    }
  }

  entries.length = 0;
  entries.push(...deduped);

  let somaPositivos = 0;
  let somaPagamentos = 0;
  for (const e of entries) {
    if (e.entryKind === 'payment') {
      somaPagamentos += e.amount;
    } else if (e.amount > 0) {
      somaPositivos += e.amount;
    }
  }

  const metadataWithCoverage = appendCoverageWarnings(
    metadata,
    somaPositivos,
    somaPagamentos,
    warnings
  );

  if (entries.length === 0) {
    warnings.push(
      'Nenhum lançamento válido encontrado. Verifique se o texto é de uma fatura Itaú.'
    );
  }

  return {
    bankId: 'itau',
    entries,
    skippedLines,
    warnings,
    metadata: metadataWithCoverage,
  };
}
