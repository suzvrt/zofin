import { todayIso } from '@/utils/date-input';
import { QrCaptureError, type ScannedExpenseDraft } from '@/qr-capture/types';
import { suggestCategoryFromMerchant } from '@/qr-capture/category-suggestions';

import { maskPixKey } from './mask-key';
import { parseEmvSubTags, parseEmvTlv, validatePixCrc } from './emv';

const PIX_GUI = 'br.gov.bcb.pix';

export type PixParseResult = {
  amount: number | null;
  merchantName: string;
  pixKeyMasked: string;
  description: string;
  chargeId: string | null;
};

export function parsePixQr(raw: string): PixParseResult {
  const payload = raw.trim();
  if (!payload.startsWith('000201') && !payload.toLowerCase().includes(PIX_GUI)) {
    throw new QrCaptureError('invalid', 'Código PIX inválido ou incompleto.');
  }

  if (payload.startsWith('000201') && !validatePixCrc(payload)) {
    throw new QrCaptureError('invalid', 'Código PIX com checksum inválido.');
  }

  const tags = parseEmvTlv(payload);
  const merchantName = tags['59']?.trim() ?? '';
  const amountRaw = tags['54'];
  const amount = amountRaw ? parsePixAmount(amountRaw) : null;

  const merchantAccount = tags['26'] ? parseEmvSubTags(tags['26']) : {};
  const pixKey = merchantAccount['01']?.trim() ?? '';
  const pixKeyMasked = maskPixKey(pixKey);

  const additional = tags['62'] ? parseEmvSubTags(tags['62']) : {};
  const chargeId = additional['05']?.trim() || null;
  const city = tags['60']?.trim();

  const description =
    merchantName || (city && city.length > 0 ? city : 'Pagamento PIX');

  return {
    amount,
    merchantName: merchantName || description,
    pixKeyMasked,
    description,
    chargeId,
  };
}

export function buildPixDraft(raw: string): ScannedExpenseDraft {
  const parsed = parsePixQr(raw);
  const suggestion = suggestCategoryFromMerchant(parsed.description);

  const notesParts: string[] = [];
  if (parsed.pixKeyMasked) notesParts.push(`Chave PIX: ${parsed.pixKeyMasked}`);
  if (parsed.chargeId) notesParts.push(`ID cobrança: ${parsed.chargeId}`);

  return {
    sourceType: 'pix',
    description: parsed.description,
    amount: parsed.amount,
    purchaseDate: todayIso(),
    paymentMethod: 'pix',
    categoryId: null,
    suggestedCategoryId: suggestion?.id ?? null,
    suggestedCategoryName: suggestion?.name ?? null,
    notes: notesParts.join('\n'),
    metadata: {
      pixKeyMasked: parsed.pixKeyMasked || undefined,
      chargeId: parsed.chargeId ?? undefined,
    },
  };
}

function parsePixAmount(value: string): number | null {
  const normalized = value.replace(',', '.').trim();
  const amount = Number.parseFloat(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}
