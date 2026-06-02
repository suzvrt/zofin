import type {
  ParseStatementResult,
  StatementBankId,
} from '@/imports/statement-import/types';
import { parseItauStatementText } from '@/imports/statement-parsers/itau/itau-text-parser';

export function parseStatementText(
  bankId: StatementBankId,
  text: string,
  options?: { dueDay?: number }
): ParseStatementResult {
  if (bankId === 'itau') {
    return parseItauStatementText(text, options);
  }
  throw new Error(`Parser de texto não disponível para: ${bankId}`);
}

export { parseItauStatementText };
