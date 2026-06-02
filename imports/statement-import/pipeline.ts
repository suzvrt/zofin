import { getCsvParser } from '@/imports/csv-parsers';
import { buildCoverageWarning } from '@/imports/statement-parsers/itau/itau-metadata';
import { findDuplicateLineNumbers } from '@/imports/statement-import/deduplication';
import { entriesToReviewItems } from '@/imports/statement-import/normalize';
import type {
  ParseStatementResult,
  ReviewImportItem,
  StatementBankId,
  StatementImportSession,
} from '@/imports/statement-import/types';
import {
  clearStatementImportSession,
  setStatementImportSession,
} from '@/imports/statement-import/session';

export type BuildImportSessionInput = {
  creditCardId: number;
  bankId: StatementBankId;
  fileName: string;
  rawCsv: string;
};

export type BuildImportSessionFromParseInput = {
  creditCardId: number;
  bankId: StatementBankId;
  fileName: string;
  parse: ParseStatementResult;
};

export type BuildImportSessionResult = {
  session: StatementImportSession;
  parse: ParseStatementResult;
};

/** Resultado parseado → sessão de revisão (com duplicatas marcadas). */
export function buildImportSessionFromParse(
  input: BuildImportSessionFromParseInput
): BuildImportSessionResult {
  const duplicateLines = findDuplicateLineNumbers(
    input.creditCardId,
    input.parse.entries
  );

  const items = entriesToReviewItems(input.parse.entries, duplicateLines);

  const coverageWarning =
    input.parse.metadata != null
      ? buildCoverageWarning(input.parse.metadata)
      : undefined;

  const session: StatementImportSession = {
    creditCardId: input.creditCardId,
    bankId: input.bankId,
    fileName: input.fileName,
    items,
    suggestedCompetence: input.parse.metadata?.suggestedCompetence ?? undefined,
    parseMetadata: input.parse.metadata,
    coverageWarning,
  };

  setStatementImportSession(session);

  return { session, parse: input.parse };
}

/** raw CSV → parsed entries → review items (com duplicatas marcadas). */
export function buildImportSession(
  input: BuildImportSessionInput
): BuildImportSessionResult {
  const parser = getCsvParser(input.bankId);
  const parse = parser.parse(input.rawCsv);
  return buildImportSessionFromParse({
    creditCardId: input.creditCardId,
    bankId: input.bankId,
    fileName: input.fileName,
    parse,
  });
}

export function startImportSession(session: StatementImportSession): void {
  setStatementImportSession(session);
}

export function finishImportSession(): void {
  clearStatementImportSession();
}

export function countImportableItems(items: ReviewImportItem[]): {
  total: number;
  importable: number;
  duplicates: number;
  excluded: number;
} {
  let importable = 0;
  let duplicates = 0;
  let excluded = 0;

  for (const item of items) {
    if (item.excluded) {
      excluded += 1;
      continue;
    }
    if (item.isDuplicate) {
      duplicates += 1;
      continue;
    }
    importable += 1;
  }

  return {
    total: items.length,
    importable,
    duplicates,
    excluded,
  };
}
