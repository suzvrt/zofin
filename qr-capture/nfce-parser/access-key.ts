export type NfceAccessKeyFields = {
  accessKey: string;
  ufCode: string;
  yearMonth: string;
  cnpj: string;
  model: string;
  series: string;
  invoiceNumber: string;
  emissionType: string;
};

/** Extrai campos da chave de acesso NFC-e (44 dígitos). */
export function parseNfceAccessKey(raw: string): NfceAccessKeyFields | null {
  const accessKey = raw.replace(/\D/g, '');
  if (accessKey.length !== 44) return null;

  return {
    accessKey,
    ufCode: accessKey.slice(0, 2),
    yearMonth: accessKey.slice(2, 6),
    cnpj: accessKey.slice(6, 20),
    model: accessKey.slice(20, 22),
    series: accessKey.slice(22, 25),
    invoiceNumber: String(Number.parseInt(accessKey.slice(25, 34), 10)),
    emissionType: accessKey.slice(34, 35),
  };
}

/** Converte AAMM da chave para ISO (meio-dia local, evita mudança de dia por TZ). */
export function accessKeyYearMonthToIso(yearMonth: string): string | null {
  if (yearMonth.length !== 4) return null;
  const yy = Number.parseInt(yearMonth.slice(0, 2), 10);
  const mm = Number.parseInt(yearMonth.slice(2, 4), 10);
  if (!Number.isFinite(yy) || !Number.isFinite(mm) || mm < 1 || mm > 12) return null;

  const year = 2000 + yy;
  const date = new Date(year, mm - 1, 1, 12, 0, 0, 0);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function formatCnpj(cnpj: string): string {
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length !== 14) return cnpj;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function maskCnpj(cnpj: string): string {
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length !== 14) return 'CNPJ ***';
  return `**.***.***/${digits.slice(8, 12)}-${digits.slice(12)}`;
}
