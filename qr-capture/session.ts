import type { ScannedExpenseDraft } from '@/qr-capture/types';

let activeDraft: ScannedExpenseDraft | null = null;

export function setQrCaptureDraft(draft: ScannedExpenseDraft): void {
  activeDraft = draft;
}

export function getQrCaptureDraft(): ScannedExpenseDraft | null {
  return activeDraft;
}

export function clearQrCaptureDraft(): void {
  activeDraft = null;
}
