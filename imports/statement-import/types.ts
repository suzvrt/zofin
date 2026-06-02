/** Identificador do banco/instituição para parsers de fatura. */
export type StatementBankId = 'xp' | 'itau';

export type StatementEntryKind =
  | 'purchase'
  | 'international'
  | 'iof'
  | 'payment'
  | 'fee';

/** Metadados extraídos da fatura Itaú (PDF/texto). */
export type ItauStatementMetadata = {
  vencimento: string | null;
  suggestedCompetence: string | null;
  totalLancamentosAtuais: number | null;
  totalPagamentos: number | null;
  totalDestaFatura: number | null;
  subtotalCartao: number | null;
  subtotalInternacional: number | null;
  coverageRatio: number | null;
  paymentCoverageRatio: number | null;
};

/** Entrada parseada antes da normalização para revisão. */
export type ParsedStatementEntry = {
  lineNumber: number;
  purchaseDate: string;
  description: string;
  amount: number;
  currentInstallment: number;
  totalInstallments: number;
  entryKind?: StatementEntryKind;
};

export type ParseStatementResult = {
  bankId: StatementBankId;
  entries: ParsedStatementEntry[];
  skippedLines: number;
  warnings: string[];
  metadata?: ItauStatementMetadata;
};

/** Item editável na tela de revisão (antes de persistir). */
export type ReviewImportItem = {
  id: string;
  lineNumber: number;
  description: string;
  /** Valor da parcela (ou total à vista). */
  amount: number;
  purchaseDate: string;
  currentInstallment: number;
  totalInstallments: number;
  categoryId: number | null;
  excluded: boolean;
  isDuplicate: boolean;
  entryKind?: StatementEntryKind;
};

export type StatementImportSession = {
  creditCardId: number;
  bankId: StatementBankId;
  fileName: string;
  items: ReviewImportItem[];
  suggestedCompetence?: string;
  parseMetadata?: ItauStatementMetadata;
  coverageWarning?: string;
};

export type StatementImportOptions = {
  /** Competência da fatura importada (YYYY-MM). */
  invoiceCompetence: string;
  /** Fatura da competência já quitada — sem débito em conta nem pendência. */
  invoiceAlreadyPaid: boolean;
};

export type ImportBatchResult = {
  imported: number;
  skippedDuplicates: number;
  skippedExcluded: number;
  errors: { itemId: string; message: string }[];
};
