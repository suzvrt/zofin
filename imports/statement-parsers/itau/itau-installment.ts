import type { InstallmentParts } from '@/imports/csv-parsers/parse-installment';

const ITAU_INSTALLMENT_RE = /^(\d{1,2})\/(\d{1,2})$/;

/** Parcela no formato Itaú (ex.: "07/12" = parcela 7 de 12). */
export function parseItauInstallmentLabel(raw: string): InstallmentParts {
  const trimmed = raw.trim();
  const match = trimmed.match(ITAU_INSTALLMENT_RE);
  if (!match) {
    return { currentInstallment: 1, totalInstallments: 1 };
  }

  const current = parseInt(match[1], 10);
  const total = parseInt(match[2], 10);
  if (
    !Number.isFinite(current) ||
    !Number.isFinite(total) ||
    current < 1 ||
    total < 1 ||
    current > total
  ) {
    return { currentInstallment: 1, totalInstallments: 1 };
  }

  return { currentInstallment: current, totalInstallments: total };
}
