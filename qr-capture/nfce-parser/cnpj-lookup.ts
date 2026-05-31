import { APP_HTTP_USER_AGENT } from '@/constants/branding';
import type { NfceCnpjLookupResult } from '@/qr-capture/nfce-parser/types';

const BRASIL_API_CNPJ = 'https://brasilapi.com.br/api/cnpj/v1';
const LOOKUP_TIMEOUT_MS = 6000;
const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

type CacheEntry = { result: NfceCnpjLookupResult; expiresAt: number };

const cache = new Map<string, CacheEntry>();

type BrasilApiCnpj = {
  razao_social?: string;
  nome_fantasia?: string | null;
};

/**
 * Consulta cadastro público do CNPJ (Brasil API — gratuita, sem auth).
 * @see https://brasilapi.com.br/docs
 */
export async function lookupMerchantByCnpj(cnpj: string): Promise<NfceCnpjLookupResult | null> {
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length !== 14) return null;

  const cached = cache.get(digits);
  if (cached && cached.expiresAt > Date.now()) return cached.result;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);

  try {
    const response = await fetch(`${BRASIL_API_CNPJ}/${digits}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': APP_HTTP_USER_AGENT,
      },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as BrasilApiCnpj;
    const legalName = data.razao_social?.trim();
    if (!legalName) return null;

    const tradeName = data.nome_fantasia?.trim() || null;
    const displayName =
      tradeName && tradeName.length > 0 && tradeName !== legalName
        ? tradeName
        : legalName;

    const result: NfceCnpjLookupResult = {
      legalName,
      tradeName,
      displayName,
    };

    cache.set(digits, { result, expiresAt: Date.now() + CACHE_TTL_MS });
    return result;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function clearCnpjLookupCache(): void {
  cache.clear();
}
