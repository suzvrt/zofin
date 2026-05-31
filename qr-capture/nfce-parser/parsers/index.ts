import type { NfceSefazParseResult } from '@/qr-capture/nfce-parser/types';

import { parseNfceEmbeddedXml, parseNfceGenericHtml } from './shared-html';
import { parseRjNfceHtml } from './rj';

const HOST_PARSERS: Record<string, (html: string) => NfceSefazParseResult> = {
  'consultadfe.fazenda.rj.gov.br': parseRjNfceHtml,
  'www4.fazenda.rj.gov.br': parseRjNfceHtml,
};

/** Escolhe parser pelo host da URL de consulta; fallback genérico + XML embutido. */
export function parseSefazHtmlByUrl(consultUrl: string, html: string): NfceSefazParseResult {
  let host = '';
  try {
    host = new URL(consultUrl).hostname.toLowerCase();
  } catch {
    /* ignore */
  }

  const hostParser = HOST_PARSERS[host];
  if (hostParser) return hostParser(html);

  const xml = parseNfceEmbeddedXml(html);
  const generic = parseNfceGenericHtml(html);
  return {
    merchantName: xml.merchantName ?? generic.merchantName,
    totalAmount: xml.totalAmount ?? generic.totalAmount,
    purchaseDateIso: xml.purchaseDateIso ?? generic.purchaseDateIso,
  };
}
