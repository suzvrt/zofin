import type { NfceSefazParseResult } from '@/qr-capture/nfce-parser/types';

/** Decodifica entidades XML/HTML comuns em páginas da SEFAZ. */
export function decodeNfceText(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Extrai dados do XML da NFC-e embutido no HTML (comum em várias SEFAZ). */
export function parseNfceEmbeddedXml(html: string): NfceSefazParseResult {
  const emitBlock = html.match(/<emit>[\s\S]*?<\/emit>/i)?.[0] ?? '';
  const fantasia = emitBlock.match(/<xFant>([^<]+)<\/xFant>/i)?.[1];
  const razao = emitBlock.match(/<xNome>([^<]+)<\/xNome>/i)?.[1];

  const merchantName = decodeNfceText(
    (fantasia && fantasia.trim().length > 0 ? fantasia : razao) ?? ''
  );

  const vnfRaw = html.match(/<vNF>([0-9]+(?:\.[0-9]+)?)<\/vNF>/i)?.[1];
  const totalAmount = vnfRaw ? Number.parseFloat(vnfRaw) : null;

  const dhEmi = html.match(/<dhEmi>([^<]+)<\/dhEmi>/i)?.[1];
  const purchaseDateIso = dhEmi ? parseDhEmiIso(dhEmi) : null;

  return {
    merchantName: merchantName || null,
    totalAmount:
      totalAmount != null && Number.isFinite(totalAmount) && totalAmount > 0
        ? totalAmount
        : null,
    purchaseDateIso,
  };
}

/** Padrões HTML genéricos (tabelas de consulta pública). */
export function parseNfceGenericHtml(html: string): NfceSefazParseResult {
  const merchantName =
    matchLabelValue(html, [
      /Nome\s*Fantasia[:\s]*([^<\n]+)/i,
      /Nome\s*\/\s*Raz[aã]o\s+Social[:\s]*([^<\n]+)/i,
      /Raz[aã]o\s+Social[:\s]*([^<\n]+)/i,
      /Emitente[:\s]*([^<\n]{3,80})/i,
    ]) ?? null;

  const txtTopo = html.match(/class="txtTopo"[^>]*>([^<]+)</i)?.[1];

  const amountRaw =
    matchLabelValue(html, [
      /Valor a pagar R\$:\s*<\/label>\s*<span[^>]*class="[^"]*txtMax[^"]*"[^>]*>([0-9.,]+)</i,
      /Valor a pagar R\$:\s*<\/label>\s*<span class="totalNumb txtMax">([0-9.,]+)</i,
      /Valor\s+a\s+Pagar[:\s]*R\$\s*([0-9.,]+)/i,
      /Valor\s+Total\s*(?:da\s+Nota)?[:\s]*R\$\s*([0-9.,]+)/i,
      /Total\s+(?:da\s+)?NFC-e[:\s]*R\$\s*([0-9.,]+)/i,
      /vNF["\s:>]+([0-9]+[.,][0-9]{2})/i,
    ]) ?? null;

  const purchaseDateIso =
    parseBrDateFromHtml(html) ?? parseDhEmiFromHtml(html) ?? parseEmissaoStrongDate(html);

  const resolvedName = merchantName ?? txtTopo ?? null;

  return {
    merchantName: resolvedName ? decodeNfceText(resolvedName) : null,
    totalAmount: parseBrMoney(amountRaw),
    purchaseDateIso,
  };
}

export function mergeSefazParseResults(
  ...results: NfceSefazParseResult[]
): NfceSefazParseResult {
  const merged: NfceSefazParseResult = {
    merchantName: null,
    totalAmount: null,
    purchaseDateIso: null,
  };

  for (const result of results) {
    if (!merged.merchantName && result.merchantName) {
      merged.merchantName = result.merchantName;
    }
    if (merged.totalAmount == null && result.totalAmount != null) {
      merged.totalAmount = result.totalAmount;
    }
    if (!merged.purchaseDateIso && result.purchaseDateIso) {
      merged.purchaseDateIso = result.purchaseDateIso;
    }
  }

  return merged;
}

function matchLabelValue(body: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = body.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

/** Valor monetário BR (ex.: "99,61" ou "1.234,56"). */
export function parseBrMoney(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function parseBrDateFromHtml(html: string): string | null {
  const brDate = matchLabelValue(html, [
    /Emiss[aã]o[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
    /Data\s+de\s+Emiss[aã]o[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
  ]);
  if (!brDate) return null;

  const [dd, mm, yyyy] = brDate.split('/');
  const day = Number.parseInt(dd, 10);
  const month = Number.parseInt(mm, 10) - 1;
  const year = Number.parseInt(yyyy, 10);
  const date = new Date(year, month, day, 12, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parseDhEmiFromHtml(html: string): string | null {
  const raw = html.match(/<dhEmi>([^<]+)<\/dhEmi>/i)?.[1];
  return raw ? parseDhEmiIso(raw) : null;
}

/** Data em blocos "Informações gerais" — ex. RJ: Emissão: </strong>24/02/2026 */
function parseEmissaoStrongDate(html: string): string | null {
  const match = html.match(
    /Emiss[aã]o:\s*<\/strong>\s*(\d{2})\/(\d{2})\/(\d{4})/i
  );
  if (!match) return null;

  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const year = Number.parseInt(match[3], 10);
  const date = new Date(year, month, day, 12, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parseDhEmiIso(raw: string): string | null {
  const trimmed = raw.trim();
  const dateOnly = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnly) {
    const date = new Date(`${dateOnly[1]}T12:00:00`);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
