/** Identificador do banco/instituição para parsers de fatura. */
export type StatementBankId = 'xp';

/** Entrada parseada antes da normalização para revisão. */
export type ParsedStatementEntry = {
  lineNumber: number;
  purchaseDate: string;
  description: string;
  amount: number;
  currentInstallment: number;
  totalInstallments: number;
};

export type ParseStatementResult = {
  bankId: StatementBankId;
  entries: ParsedStatementEntry[];
  skippedLines: number;
  warnings: string[];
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
};

export type StatementImportSession = {
  creditCardId: number;
  bankId: StatementBankId;
  fileName: string;
  items: ReviewImportItem[];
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
