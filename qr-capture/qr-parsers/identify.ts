export type QrPayloadKind = 'pix' | 'nfce' | 'unknown';

const PIX_PAYLOAD_PREFIX = '000201';
const PIX_GUI = 'br.gov.bcb.pix';

const NFCE_URL_HINTS = [
  'nfce',
  'sefaz',
  'fazenda',
  'nfe.fazenda',
  'dfe-portal',
  'qrcode',
];

/** Identifica o tipo de QR a partir do conteúdo decodificado (sem rede). */
export function identifyQrPayload(raw: string): QrPayloadKind {
  const trimmed = raw.trim();
  if (!trimmed) return 'unknown';

  if (isPixPayload(trimmed)) return 'pix';
  if (isNfcePayload(trimmed)) return 'nfce';

  return 'unknown';
}

function isPixPayload(value: string): boolean {
  if (value.startsWith(PIX_PAYLOAD_PREFIX)) return true;
  const lower = value.toLowerCase();
  return lower.includes(PIX_GUI);
}

function isNfcePayload(value: string): boolean {
  const lower = value.toLowerCase();

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    if (NFCE_URL_HINTS.some((hint) => lower.includes(hint))) return true;
    try {
      const url = new URL(value);
      const p = url.searchParams.get('p');
      if (p && extractAccessKeyFromParam(p)) return true;
    } catch {
      /* ignore malformed URL */
    }
  }

  if (/^\d{44}(\||%7C)/i.test(value)) return true;

  return false;
}

function extractAccessKeyFromParam(param: string): string | null {
  const first = param.split('|')[0]?.replace(/\D/g, '') ?? '';
  return first.length === 44 ? first : null;
}
