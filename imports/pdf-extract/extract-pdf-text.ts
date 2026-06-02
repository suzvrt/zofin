import type {
  ExtractPdfTextInput,
  ExtractPdfTextResult,
} from '@/imports/pdf-extract/types';
import { PdfExtractError } from '@/imports/pdf-extract/types';

/** Web: importação PDF não suportada nesta plataforma. */
export async function extractPdfText(
  _input: ExtractPdfTextInput
): Promise<ExtractPdfTextResult> {
  throw new PdfExtractError(
    'unsupported',
    'Importação de PDF disponível apenas no app Android.'
  );
}

export { PdfExtractError };
