const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export type DigitSlot = {
  key: string;
  digit: number;
  columnIndex: number;
};

export type CounterPart =
  | { kind: 'static'; text: string }
  | { kind: 'digit'; slot: DigitSlot };

export function buildCounterParts(value: number): {
  parts: CounterPart[];
  totalDigitColumns: number;
} {
  const formatted = currencyFormatter.formatToParts(value);
  const parts: CounterPart[] = [];
  let columnIndex = 0;

  const pushStatic = (text: string) => {
    const last = parts[parts.length - 1];
    if (last?.kind === 'static') {
      last.text += text;
    } else {
      parts.push({ kind: 'static', text });
    }
  };

  for (const segment of formatted) {
    switch (segment.type) {
      case 'minusSign':
      case 'currency':
      case 'literal':
      case 'group':
      case 'decimal':
        pushStatic(segment.value);
        break;
      case 'integer':
      case 'fraction':
        for (const char of segment.value) {
          parts.push({
            kind: 'digit',
            slot: {
              key: `d-${columnIndex}`,
              digit: Number(char),
              columnIndex,
            },
          });
          columnIndex += 1;
        }
        break;
      default:
        break;
    }
  }

  return { parts, totalDigitColumns: columnIndex };
}

/** Texto estático equivalente a formatCurrency (para medir largura de dígito). */
export function formatCurrencyLabel(value: number): string {
  return currencyFormatter.format(value);
}
