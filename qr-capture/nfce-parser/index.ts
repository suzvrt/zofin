import { todayIso } from '@/utils/date-input';
import { QrCaptureError, type ScannedExpenseDraft } from '@/qr-capture/types';
import { suggestCategoryFromMerchant } from '@/qr-capture/category-suggestions';

import { maskCnpj } from './access-key';
import { enrichNfceHybrid, type EnrichNfceOptions } from './enrich';
export { shouldLoadSefazViaWebView, isJsRenderedSefazUrl } from './sefaz-webview';
export type { SefazDomExtractPayload } from './sefaz-dom-script';
import { parseNfceUrl } from './url-parser';

export type { NfceMergedEnrichment } from './types';
export {
  enrichNfceHybrid,
  refreshSefazEnrichment,
  type EnrichNfceOptions,
} from './enrich';

export async function buildNfceDraft(
  raw: string,
  options?: EnrichNfceOptions
): Promise<ScannedExpenseDraft> {
  const parsed = parseNfceUrl(raw);
  if (!parsed) {
    throw new QrCaptureError(
      'unsupported',
      'QR Code de nota fiscal não reconhecido. Use o QR da NFC-e impresso no cupom.'
    );
  }

  const enriched = await enrichNfceHybrid(
    {
      consultUrl: parsed.consultUrl,
      accessKeyFields: parsed.accessKeyFields,
      qrAmount: parsed.totalAmount,
      qrPurchaseDateIso: parsed.purchaseDateIso,
    },
    options
  );

  const suggestion = suggestCategoryFromMerchant(enriched.description);
  const notesParts = [
    `Nota nº ${parsed.accessKeyFields.invoiceNumber}`,
    `CNPJ ${maskCnpj(parsed.accessKeyFields.cnpj)}`,
    `Chave ${parsed.accessKeyFields.accessKey.slice(0, 8)}…${parsed.accessKeyFields.accessKey.slice(-4)}`,
  ];

  return {
    sourceType: 'nfce',
    description: enriched.description,
    amount: enriched.amount,
    purchaseDate: enriched.purchaseDate || todayIso(),
    paymentMethod: 'debit_account',
    categoryId: null,
    suggestedCategoryId: suggestion?.id ?? null,
    suggestedCategoryName: suggestion?.name ?? null,
    notes: notesParts.join('\n'),
    metadata: {
      merchantDocument: maskCnpj(parsed.accessKeyFields.cnpj),
      invoiceNumber: parsed.accessKeyFields.invoiceNumber,
      accessKey: parsed.accessKeyFields.accessKey,
      consultUrl: parsed.consultUrl ?? undefined,
      descriptionSource: enriched.descriptionSource,
      amountSource: enriched.amountSource ?? undefined,
      fieldHints: enriched.fieldHints,
    },
  };
}
