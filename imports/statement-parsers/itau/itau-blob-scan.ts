import type { StatementEntryKind } from '@/imports/statement-import/types';
import {
  lineSignature,
  parseIofLine,
  parseTransactionLine,
  type ParsedItauLine,
} from '@/imports/statement-parsers/itau/itau-line-parser';

const BLOB_TX_RE =
  /\b(\d{2}\/\d{2})\s+(.+?)\s+(-?[\d.]+,\d{2})\b/g;

function inferKind(middle: string): StatementEntryKind {
  if (/^PAGAMENTO\b/i.test(middle.trim())) return 'payment';
  return 'purchase';
}

/**
 * Varredura no texto inteiro quando o PDF não preserva quebras de linha.
 */
export function scanTransactionsFromBlob(
  text: string,
  vencDate: Date | null,
  futureExclude: Set<string>
): ParsedItauLine[] {
  const found: ParsedItauLine[] = [];
  const seen = new Set<string>();

  const iof = parseIofLine(text, vencDate, 0);
  if (iof) {
    const sig = lineSignature(iof);
    if (!futureExclude.has(sig) && !seen.has(sig)) {
      seen.add(sig);
      found.push(iof);
    }
  }

  let match: RegExpExecArray | null;
  const re = new RegExp(BLOB_TX_RE.source, 'g');

  while ((match = re.exec(text)) !== null) {
    const synthetic = `${match[1]} ${match[2].trim()} ${match[3]}`;
    const kind = inferKind(match[2]);
    const parsed = parseTransactionLine(synthetic, vencDate, kind);
    if (!parsed) continue;

    const sig = lineSignature(parsed);
    if (futureExclude.has(sig) || seen.has(sig)) continue;
    seen.add(sig);
    found.push(parsed);
  }

  return found;
}
