import {
  accessKeyYearMonthToIso,
  formatCnpj,
  parseNfceAccessKey,
  type NfceAccessKeyFields,
} from './access-key';

export type NfceUrlParseResult = {
  consultUrl: string | null;
  accessKeyFields: NfceAccessKeyFields;
  totalAmount: number | null;
  purchaseDateIso: string | null;
};

const NFCE_HOST_HINTS = ['nfce', 'sefaz', 'fazenda', 'nfe', 'dfe'];

export function parseNfceUrl(raw: string): NfceUrlParseResult | null {
  const trimmed = raw.trim();
  let url: URL;

  try {
    url = new URL(trimmed);
  } catch {
    return parseNfceParamOnly(trimmed);
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();
  const looksLikeNfce =
    NFCE_HOST_HINTS.some((hint) => host.includes(hint) || path.includes(hint)) ||
    url.searchParams.has('p');

  if (!looksLikeNfce) return null;

  const param = url.searchParams.get('p');
  if (!param) return null;

  return parseNfceParam(param, url.toString());
}

function parseNfceParamOnly(value: string): NfceUrlParseResult | null {
  const param = value.includes('|') ? value : null;
  if (!param) return null;
  return parseNfceParam(param, null);
}

function parseNfceParam(param: string, consultUrl: string | null): NfceUrlParseResult | null {
  const parts = param.split('|').map((p) => p.trim());
  const accessKeyFields = parseNfceAccessKey(parts[0] ?? '');
  if (!accessKeyFields) return null;

  const version = parts[1] ?? '';
  let totalAmount: number | null = null;
  let purchaseDateIso = accessKeyYearMonthToIso(accessKeyFields.yearMonth);

  if (version === '2' && parts.length >= 7) {
    const emissionType = accessKeyFields.emissionType;
    if (emissionType === '9') {
      totalAmount = parseVnf(parts[4]);
      const day = parts[3];
      purchaseDateIso = mergeOfflineDay(purchaseDateIso, day);
    }
  }

  return {
    consultUrl,
    accessKeyFields,
    totalAmount,
    purchaseDateIso,
  };
}

function parseVnf(value: string | undefined): number | null {
  if (!value) return null;
  const normalized = value.replace(',', '.').trim();
  const amount = Number.parseFloat(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

function mergeOfflineDay(baseIso: string | null, day: string | undefined): string | null {
  if (!baseIso || !day) return baseIso;
  const dayNum = Number.parseInt(day, 10);
  if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 31) return baseIso;

  const base = new Date(baseIso);
  const merged = new Date(
    base.getFullYear(),
    base.getMonth(),
    dayNum,
    12,
    0,
    0,
    0
  );
  if (Number.isNaN(merged.getTime())) return baseIso;
  return merged.toISOString();
}

export function buildNfceDescriptionFallback(fields: NfceAccessKeyFields): string {
  return `NFC-e ${fields.invoiceNumber} · CNPJ ${formatCnpj(fields.cnpj)}`;
}
