import type { PaymentMethod } from '@/constants/payment-method';

export type QrCaptureSourceType = 'nfce' | 'pix';

/** Metadados exibidos na revisão — nunca inclui o QR bruto. */
export type ScannedExpenseMetadata = {
  merchantDocument?: string;
  invoiceNumber?: string;
  accessKey?: string;
  consultUrl?: string;
  descriptionSource?: 'sefaz' | 'cnpj_fantasia' | 'cnpj_razao' | 'fallback';
  amountSource?: 'sefaz' | 'qr';
  fieldHints?: {
    amount?: string;
    description?: string;
  };
  pixKeyMasked?: string;
  chargeId?: string;
  pixDescription?: string;
};

/** Rascunho normalizado após o parse, pronto para a tela de revisão. */
export type ScannedExpenseDraft = {
  sourceType: QrCaptureSourceType;
  description: string;
  amount: number | null;
  purchaseDate: string;
  paymentMethod: PaymentMethod;
  categoryId: number | null;
  suggestedCategoryId: number | null;
  suggestedCategoryName: string | null;
  notes: string;
  metadata: ScannedExpenseMetadata;
};

export type QrCaptureErrorCode =
  | 'invalid'
  | 'unsupported'
  | 'nfce_unavailable'
  | 'read_failed'
  | 'network';

export class QrCaptureError extends Error {
  readonly code: QrCaptureErrorCode;

  constructor(code: QrCaptureErrorCode, message: string) {
    super(message);
    this.name = 'QrCaptureError';
    this.code = code;
  }
}
