export type InstallmentParts = {
  currentInstallment: number;
  totalInstallments: number;
};

const INSTALLMENT_RE = /^(\d+)\s*de\s*(\d+)$/i;

/** Interpreta texto de parcela (ex.: "2 de 4"). Vazio → à vista (1/1). */
export function parseInstallmentLabel(raw: string | undefined | null): InstallmentParts {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { currentInstallment: 1, totalInstallments: 1 };
  }

  const match = trimmed.match(INSTALLMENT_RE);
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
