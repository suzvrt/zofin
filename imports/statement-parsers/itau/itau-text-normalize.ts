/** Colapsa espaços sem quebrar linhas. */
export function collapseSpaces(text: string): string {
  return text.replace(/[^\S\n]+/g, ' ');
}

/**
 * PDF (pdf.js) costuma juntar lançamentos na mesma linha.
 * Insere quebra antes de padrões "DD/MM descrição".
 */
export function insertBreaksBeforeTransactionDates(text: string): string {
  let out = text;

  // Compras/pagamentos: data + texto (não parcela NN/NN no meio sem descrição)
  out = out.replace(
    /([^\d\n])(\d{2}\/\d{2})\s+(?=[A-Za-zÀ-ú*])/g,
    '$1\n$2 '
  );

  // IOF e totais em linha própria
  out = out.replace(/(\s)(Repasse de IOF em R\$)/gi, '\n$2');
  out = out.replace(/(\s)(Total dos lançamentos atuais)/gi, '\n$2');
  out = out.replace(/(\s)(Pagamentos efetuados)/gi, '\n$2');
  out = out.replace(
    /(\s)(Lançamentos:\s*compras e saques)/gi,
    '\n$2'
  );
  out = out.replace(
    /(\s)(Lançamentos internacionais)/gi,
    '\n$2'
  );

  return out;
}

export function normalizeItauExtractedText(raw: string): string {
  const noBom = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const unified = noBom.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const withBreaks = insertBreaksBeforeTransactionDates(unified);
  return collapseSpaces(withBreaks)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}
