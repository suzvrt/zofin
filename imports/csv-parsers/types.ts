import type { ParseStatementResult } from '@/imports/statement-import/types';

export type CsvParser = {
  id: string;
  label: string;
  parse: (rawCsv: string) => ParseStatementResult;
};
