import type { Investment } from '@/types/investments';
import {
  FIXED_INCOME_SUBTYPE_LABELS,
  type FixedIncomeSubtype,
} from '@/constants/investment';

export function subtypeLabel(subtype: string | null): string {
  if (subtype && subtype in FIXED_INCOME_SUBTYPE_LABELS) {
    return FIXED_INCOME_SUBTYPE_LABELS[subtype as FixedIncomeSubtype];
  }
  return 'Renda fixa';
}

export function typeLabel(type: Investment['type']): string {
  return type === 'fii' ? 'FII' : 'Renda fixa';
}
