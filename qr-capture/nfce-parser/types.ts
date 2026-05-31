export type NfceDescriptionSource =
  | 'sefaz'
  | 'cnpj_fantasia'
  | 'cnpj_razao'
  | 'fallback';

export type NfceAmountSource = 'sefaz' | 'qr' | null;

export type NfceEnrichmentSlice = {
  merchantName: string | null;
  totalAmount: number | null;
  purchaseDateIso: string | null;
};

export type NfceSefazParseResult = NfceEnrichmentSlice & {
  blockedByIp?: boolean;
  parseFailed?: boolean;
};

export type NfceCnpjLookupResult = {
  legalName: string;
  tradeName: string | null;
  /** Melhor nome para exibir na descrição. */
  displayName: string;
};

/** Mensagens exibidas no campo correspondente da tela de revisão. */
export type NfceFieldHints = {
  amount?: string;
  description?: string;
};

export type NfceMergedEnrichment = {
  description: string;
  descriptionSource: NfceDescriptionSource;
  amount: number | null;
  amountSource: NfceAmountSource;
  purchaseDate: string;
  fieldHints: NfceFieldHints;
  cnpjDisplayName: string | null;
};
