import { buildNfceDraft } from '@/qr-capture/nfce-parser';
import { buildPixDraft } from '@/qr-capture/pix-parser';
import { QrCaptureError, type ScannedExpenseDraft } from '@/qr-capture/types';

import { identifyQrPayload } from './identify';

/**
 * Identifica o tipo do QR, delega ao parser específico e retorna rascunho normalizado.
 * Não persiste o conteúdo bruto do QR.
 */
import type { EnrichNfceOptions } from '@/qr-capture/nfce-parser/enrich';

export type ProcessQrOptions = {
  nfce?: EnrichNfceOptions;
};

export async function processQrPayload(
  raw: string,
  options?: ProcessQrOptions
): Promise<ScannedExpenseDraft> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new QrCaptureError('invalid', 'QR Code vazio ou ilegível.');
  }

  const kind = identifyQrPayload(trimmed);

  switch (kind) {
    case 'pix':
      return buildPixDraft(trimmed);
    case 'nfce':
      return buildNfceDraft(trimmed, options?.nfce);
    default:
      throw new QrCaptureError(
        'unsupported',
        'QR Code não suportado. Use o QR da NFC-e ou um código PIX.'
      );
  }
}

export { identifyQrPayload } from './identify';
