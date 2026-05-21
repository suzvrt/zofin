import type { CsvParser } from '@/imports/csv-parsers/types';
import { xpCsvParser } from '@/imports/csv-parsers/xp-parser';
import type { StatementBankId } from '@/imports/statement-import/types';

const parsers: Record<StatementBankId, CsvParser> = {
  xp: xpCsvParser,
};

export function getCsvParser(bankId: StatementBankId): CsvParser {
  return parsers[bankId];
}

export { xpCsvParser };
