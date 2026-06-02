import { File } from 'expo-file-system';

import { bytesToBase64 } from '@/imports/pdf-extract/bytes-to-base64';

/** Lê o PDF do URI local como base64 (para WebView + pdf.js). */
export async function readPdfUriAsBase64(uri: string): Promise<string> {
  const file = new File(uri);
  return bytesToBase64(await file.bytes());
}
