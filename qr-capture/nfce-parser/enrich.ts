import { todayIso } from '@/utils/date-input';
import { QrCaptureError } from '@/qr-capture/types';

import { lookupMerchantByCnpj } from './cnpj-lookup';
import { detectSefazIpBlockPage } from './detect-blocked';
import { parseSefazHtmlByUrl } from './parsers';
import {
  domExtractToParseResult,
  type SefazDomExtractPayload,
} from './sefaz-dom-script';
import type {
  NfceAmountSource,
  NfceDescriptionSource,
  NfceFieldHints,
  NfceMergedEnrichment,
  NfceSefazParseResult,
} from './types';
import { buildNfceDescriptionFallback } from './url-parser';
import type { NfceAccessKeyFields } from './access-key';

const SEFAZ_FETCH_TIMEOUT_MS = 10000;

const SEFAZ_FETCH_HEADERS: HeadersInit = {
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'pt-BR,pt;q=0.9',
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
};

export type EnrichNfceInput = {
  consultUrl: string | null;
  accessKeyFields: NfceAccessKeyFields;
  qrAmount: number | null;
  qrPurchaseDateIso: string | null;
};

export type EnrichNfceOptions = {
  /** HTML/DOM já renderizado (WebView) — evita fetch incompleto. */
  sefazDomExtract?: SefazDomExtractPayload | null;
  /** HTML bruto da página renderizada (fallback do parser). */
  sefazRenderedHtml?: string | null;
};

/** Consulta SEFAZ + CNPJ em paralelo e funde com prioridade para dados da nota. */
export async function enrichNfceHybrid(
  input: EnrichNfceInput,
  options?: EnrichNfceOptions
): Promise<NfceMergedEnrichment> {
  const { consultUrl, accessKeyFields, qrAmount, qrPurchaseDateIso } = input;

  const cnpjPromise = lookupMerchantByCnpj(accessKeyFields.cnpj);

  let sefaz: NfceSefazParseResult | null = null;

  if (options?.sefazDomExtract && consultUrl) {
    sefaz = domExtractToParseResult(options.sefazDomExtract);
  } else if (options?.sefazRenderedHtml && consultUrl) {
    sefaz = parseSefazHtmlByUrl(consultUrl, options.sefazRenderedHtml);
  } else if (consultUrl) {
    try {
      sefaz = await fetchSefazConsult(consultUrl);
    } catch (error) {
      if (error instanceof QrCaptureError && error.code === 'network') throw error;
    }
  }

  const cnpj = await cnpjPromise;

  let description = buildNfceDescriptionFallback(accessKeyFields);
  let descriptionSource: NfceDescriptionSource = 'fallback';
  let amount: number | null = qrAmount;
  let amountSource: NfceAmountSource = qrAmount != null ? 'qr' : null;
  let purchaseDate = qrPurchaseDateIso ?? todayIso();

  if (sefaz?.merchantName) {
    description = sefaz.merchantName;
    descriptionSource = 'sefaz';
  } else if (cnpj) {
    description = cnpj.displayName;
    descriptionSource =
      cnpj.tradeName && cnpj.tradeName.length > 0 ? 'cnpj_fantasia' : 'cnpj_razao';
  }

  if (sefaz?.totalAmount != null) {
    amount = sefaz.totalAmount;
    amountSource = 'sefaz';
  }

  if (sefaz?.purchaseDateIso) {
    purchaseDate = sefaz.purchaseDateIso;
  }

  const fieldHints = buildFieldHints({
    descriptionSource,
    amount,
    amountSource,
    sefaz,
  });

  return {
    description,
    descriptionSource,
    amount,
    amountSource,
    purchaseDate,
    fieldHints,
    cnpjDisplayName: cnpj?.displayName ?? null,
  };
}

function buildFieldHints(params: {
  descriptionSource: NfceDescriptionSource;
  amount: number | null;
  amountSource: NfceAmountSource;
  sefaz: NfceSefazParseResult | null;
}): NfceFieldHints {
  const hints: NfceFieldHints = {};

  if (params.descriptionSource === 'cnpj_fantasia' || params.descriptionSource === 'cnpj_razao') {
    hints.description = 'Nome sugerido pelo CNPJ — confira se bate com o cupom.';
  } else if (params.descriptionSource === 'fallback') {
    hints.description = 'Não identificamos o estabelecimento. Digite como quer registrar.';
  }

  if (params.amount == null) {
    if (params.sefaz?.blockedByIp) {
      hints.amount =
        'A consulta da nota foi bloqueada nesta rede. Digite o valor ou busque na nota abaixo.';
    } else {
      hints.amount = 'Não lemos o valor da nota. Digite o total da compra.';
    }
  }

  return hints;
}

async function fetchSefazConsult(consultUrl: string): Promise<NfceSefazParseResult | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEFAZ_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(consultUrl, {
      signal: controller.signal,
      headers: SEFAZ_FETCH_HEADERS,
    });

    const body = await response.text();

    if (detectSefazIpBlockPage(body)) {
      return {
        merchantName: null,
        totalAmount: null,
        purchaseDateIso: null,
        blockedByIp: true,
      };
    }

    if (!response.ok) {
      throw new QrCaptureError(
        'nfce_unavailable',
        'A SEFAZ não retornou os dados da nota.'
      );
    }

    const parsed = parseSefazHtmlByUrl(consultUrl, body);
    const hasData = Boolean(parsed.merchantName || parsed.totalAmount != null);

    return {
      ...parsed,
      parseFailed: !hasData,
    };
  } catch (error) {
    if (error instanceof QrCaptureError) throw error;

    if (error instanceof Error && error.name === 'AbortError') {
      throw new QrCaptureError(
        'network',
        'A consulta da nota fiscal demorou demais. Tente novamente.'
      );
    }

    throw new QrCaptureError(
      'network',
      'Falha de rede ao consultar a SEFAZ. Verifique a conexão.'
    );
  } finally {
    clearTimeout(timeout);
  }
}

/** Reconsulta a SEFAZ (WebView ou fetch) a partir da URL do QR. */
export async function refreshSefazEnrichment(
  consultUrl: string,
  current: NfceMergedEnrichment,
  options?: Pick<EnrichNfceOptions, 'sefazDomExtract' | 'sefazRenderedHtml'>
): Promise<NfceMergedEnrichment> {
  let sefaz: NfceSefazParseResult | null = null;

  if (options?.sefazDomExtract) {
    sefaz = domExtractToParseResult(options.sefazDomExtract);
  } else if (options?.sefazRenderedHtml) {
    sefaz = parseSefazHtmlByUrl(consultUrl, options.sefazRenderedHtml);
  } else {
    try {
      sefaz = await fetchSefazConsult(consultUrl);
    } catch (error) {
      if (error instanceof QrCaptureError && error.code === 'network') throw error;
    }
  }

  let description = current.description;
  let descriptionSource = current.descriptionSource;
  let amount = current.amount;
  let amountSource = current.amountSource;
  let purchaseDate = current.purchaseDate;

  if (sefaz?.merchantName) {
    description = sefaz.merchantName;
    descriptionSource = 'sefaz';
  }

  if (sefaz?.totalAmount != null) {
    amount = sefaz.totalAmount;
    amountSource = 'sefaz';
  }

  if (sefaz?.purchaseDateIso) {
    purchaseDate = sefaz.purchaseDateIso;
  }

  const fieldHints = buildFieldHints({
    descriptionSource,
    amount,
    amountSource,
    sefaz,
  });

  return {
    ...current,
    description,
    descriptionSource,
    amount,
    amountSource,
    purchaseDate,
    fieldHints,
  };
}
