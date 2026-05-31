import type { NfceSefazParseResult } from '@/qr-capture/nfce-parser/types';

import {
  decodeNfceText,
  mergeSefazParseResults,
  parseBrMoney,
  parseNfceEmbeddedXml,
  parseNfceGenericHtml,
} from './shared-html';

/**
 * Parser da consulta pública NFC-e — SEFAZ-RJ (consultadfe.fazenda.rj.gov.br).
 * Layout mobile: resultadoQRCode2.faces (ver example/ no repositório).
 */
export function parseRjNfceHtml(html: string): NfceSefazParseResult {
  const mob = parseRjNfceMobPage(html);
  const xml = parseNfceEmbeddedXml(html);
  const generic = parseNfceGenericHtml(html);
  const labels = parseRjLabelTables(html);

  return mergeSefazParseResults(mob, xml, generic, labels);
}

/**
 * Página DANFE NFC-e mobile do RJ (nfceMob.css).
 * - Estabelecimento: div.txtTopo
 * - Valor total: #totalNota → label "Valor a pagar R$:" + span.totalNumb.txtMax
 * - Emissão: strong "Emissão:" + data BR
 */
function parseRjNfceMobPage(html: string): NfceSefazParseResult {
  const merchantName = parseRjTxtTopo(html);
  const totalAmount = parseRjValorAPagar(html);
  const purchaseDateIso = parseRjEmissaoDate(html);

  return {
    merchantName,
    totalAmount,
    purchaseDateIso,
  };
}

function parseRjTxtTopo(html: string): string | null {
  const match = html.match(/class="txtTopo"[^>]*>([^<]+)</i);
  if (!match?.[1]) return null;
  const name = decodeNfceText(match[1]);
  return name.length > 0 ? name : null;
}

function parseRjValorAPagar(html: string): number | null {
  const patterns = [
    /Valor a pagar R\$:\s*<\/label>\s*<span class="totalNumb txtMax">([0-9.,]+)<\/span>/i,
    /Valor a pagar R\$:\s*<\/label>\s*<span[^>]*\btxtMax\b[^>]*>([0-9.,]+)<\/span>/i,
    /class="linhaShade"[^>]*>[\s\S]*?Valor a pagar R\$:[\s\S]*?txtMax">([0-9.,]+)</i,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    const value = parseBrMoney(match?.[1]);
    if (value != null) return value;
  }

  const totalNotaBlock = extractTotalNotaBlock(html);
  if (totalNotaBlock) {
    const inBlock = totalNotaBlock.match(
      /Valor a pagar R\$:[\s\S]*?txtMax">([0-9.,]+)</i
    );
    const value = parseBrMoney(inBlock?.[1]);
    if (value != null) return value;
  }

  return null;
}

function extractTotalNotaBlock(html: string): string | null {
  const start = html.search(/id="totalNota"/i);
  if (start < 0) return null;

  const slice = html.slice(start);
  const end = slice.search(/<\/div>\s*<\/div>\s*<div class="txtCenter" id="infos"/i);
  if (end > 0) return slice.slice(0, end);
  return slice.slice(0, 2500);
}

function parseRjEmissaoDate(html: string): string | null {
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

/** Rótulos em layout alternativo (tabelas antigas). */
function parseRjLabelTables(html: string): NfceSefazParseResult {
  const merchantName =
    matchAfterTag(html, 'Nome / Razão Social') ??
    matchAfterTag(html, 'Nome Fantasia') ??
    matchAfterTag(html, 'Razão Social') ??
    null;

  const totalRaw =
    matchAfterTag(html, 'Valor a pagar') ??
    matchAfterTag(html, 'Valor Total da Nota') ??
    matchAfterTag(html, 'Valor total') ??
    null;

  return {
    merchantName,
    totalAmount: parseBrMoney(totalRaw),
    purchaseDateIso: null,
  };
}

function matchAfterTag(html: string, label: string): string | null {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `${escaped}[^<]*</[^>]+>\\s*<[^>]+>\\s*([^<]{2,120})`,
    'i'
  );
  const match = html.match(pattern);
  return match?.[1]?.trim() || null;
}
