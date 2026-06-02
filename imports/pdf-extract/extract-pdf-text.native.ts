import { PdfExtractError } from '@/imports/pdf-extract/types';

/**
 * Extração via `PdfTextExtractWebView` (pdf.js na WebView).
 * Esta função não é usada diretamente no Android.
 */
export async function extractPdfText(): Promise<never> {
  throw new PdfExtractError(
    'unsupported',
    'Use PdfTextExtractWebView para extrair texto do PDF.'
  );
}

export { PdfExtractError };
