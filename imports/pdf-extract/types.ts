export type ExtractPdfTextInput = {
  uri: string;
  password: string;
};

export type ExtractPdfTextResult = {
  text: string;
};

export type ExtractPdfTextErrorCode =
  | 'wrong_password'
  | 'unreadable'
  | 'unsupported';

export class PdfExtractError extends Error {
  readonly code: ExtractPdfTextErrorCode;

  constructor(code: ExtractPdfTextErrorCode, message: string) {
    super(message);
    this.name = 'PdfExtractError';
    this.code = code;
  }
}
