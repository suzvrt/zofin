const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export type DigitSlot = {
  key: string;
  digit: number;
  /** Dígito de partida na transição (0 = rolar desde o topo). */
  fromDigit: number;
  columnIndex: number;
};

export type CounterPart =
  | { kind: 'static'; text: string }
  | { kind: 'digit'; slot: DigitSlot };

function extractDigitValues(value: number): number[] {
  const formatted = currencyFormatter.formatToParts(value);
  const digits: number[] = [];
  for (const segment of formatted) {
    if (segment.type === 'integer' || segment.type === 'fraction') {
      for (const char of segment.value) {
        digits.push(Number(char));
      }
    }
  }
  return digits;
}

/** Alinha colunas de dígitos pela direita (centavos alinhados). */
function alignDigitFromValues(
  toDigits: number[],
  fromValue?: number
): number[] {
  if (fromValue == null) return toDigits.map(() => 0);
  const fromDigits = extractDigitValues(fromValue);
  const len = toDigits.length;
  const result: number[] = [];
  for (let i = 0; i < len; i++) {
    const fromIdx = fromDigits.length - len + i;
    result.push(fromIdx >= 0 ? fromDigits[fromIdx]! : 0);
  }
  return result;
}

export function buildCounterParts(
  value: number,
  fromValue?: number
): {
  parts: CounterPart[];
  totalDigitColumns: number;
} {
  const formatted = currencyFormatter.formatToParts(value);
  const parts: CounterPart[] = [];
  let columnIndex = 0;
  const toDigits: number[] = [];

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
          const digit = Number(char);
          toDigits.push(digit);
          parts.push({
            kind: 'digit',
            slot: {
              key: `d-${columnIndex}`,
              digit,
              fromDigit: 0,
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

  const fromDigits = alignDigitFromValues([...toDigits], fromValue);
  let digitIdx = 0;
  for (const part of parts) {
    if (part.kind === 'digit') {
      part.slot.fromDigit = fromDigits[digitIdx] ?? 0;
      digitIdx += 1;
    }
  }

  return { parts, totalDigitColumns: columnIndex };
}

/** Texto estático equivalente a formatCurrency (para medir largura de dígito). */
export function formatCurrencyLabel(value: number): string {
  return currencyFormatter.format(value);
}
