import type { InvestmentReference, SimulatorMode } from '@/services/purchase-simulator';

export type UserMinDiscountKey = 'none' | '10' | '12' | '15';

export type SimulatorDraft = {
  mode: SimulatorMode;
  productCents: number;
  availableCents: number;
  installments: string;
  interestPercent: string;
  cdiPercent: string;
  reference: InvestmentReference;
  offeredCashCents: number;
  userMinDiscountKey: UserMinDiscountKey;
};

export type HybridDraft = {
  listPriceCents: number;
  downPaymentCents: number;
  interestFreeCents: number;
  interestFreeInstallments: string;
  financedCents: number;
  financedInstallments: string;
  cardFixedPercent: string;
  cardPerInstallmentPercent: string;
};

export const REFERENCE_CHIP_OPTIONS = [
  { key: 'cdb100', label: 'CDB 100% CDI' },
  { key: 'cdb105', label: 'CDB 105% CDI' },
  { key: 'cdb110', label: 'CDB 110% CDI' },
  { key: 'poupanca', label: 'Poupança' },
] as const;

export type ReferenceChipKey = (typeof REFERENCE_CHIP_OPTIONS)[number]['key'];

export function referenceToChipKey(ref: InvestmentReference): ReferenceChipKey {
  if (ref.kind === 'poupanca') return 'poupanca';
  if (ref.cdiPercent === 105) return 'cdb105';
  if (ref.cdiPercent === 110) return 'cdb110';
  return 'cdb100';
}

export function chipKeyToReference(key: ReferenceChipKey): InvestmentReference {
  switch (key) {
    case 'cdb105':
      return { kind: 'cdb', cdiPercent: 105 };
    case 'cdb110':
      return { kind: 'cdb', cdiPercent: 110 };
    case 'poupanca':
      return { kind: 'poupanca' };
    default:
      return { kind: 'cdb', cdiPercent: 100 };
  }
}

export function userMinDiscountFromKey(key: UserMinDiscountKey): number | null {
  if (key === 'none') return null;
  return parseInt(key, 10);
}

export const USER_MIN_DISCOUNT_OPTIONS = [
  { key: 'none' as const, label: 'Sem regra' },
  { key: '10' as const, label: '≥ 10%' },
  { key: '12' as const, label: '≥ 12%' },
  { key: '15' as const, label: '≥ 15%' },
];
