/** Classificação de entradas financeiras (receita / renda). */
export type IncomeType =
  | 'salary'
  | 'investment_yield'
  | 'dividend'
  | 'cashback'
  | 'refund'
  | 'other';

export const INCOME_TYPES: IncomeType[] = [
  'salary',
  'investment_yield',
  'dividend',
  'cashback',
  'refund',
  'other',
];

export const INCOME_TYPE_LABELS: Record<IncomeType, string> = {
  salary: 'Salário',
  investment_yield: 'Rendimento',
  dividend: 'Dividendo',
  cashback: 'Cashback',
  refund: 'Reembolso',
  other: 'Outra entrada',
};

export const INCOME_TYPE_HINTS: Record<IncomeType, string> = {
  salary: 'Renda de trabalho — entra na receita do mês.',
  investment_yield:
    'Rendimento de renda fixa, conta remunerada, etc. Use descrição agregada (ex.: Rendimentos Maio/2026).',
  dividend: 'Proventos de FII ou ações — pode vincular ao investimento.',
  cashback: 'Devolução de compras ou programas de pontos.',
  refund: 'Estorno ou reembolso de despesa.',
  other: 'Entrada que não se encaixa nas categorias acima.',
};

export const INCOME_TYPE_PLACEHOLDERS: Record<IncomeType, string> = {
  salary: 'Ex: Salário março...',
  investment_yield: 'Ex: Rendimentos Maio/2026...',
  dividend: 'Ex: Dividendos HGLG11...',
  cashback: 'Ex: Cashback Mercado Livre...',
  refund: 'Ex: Reembolso viagem...',
  other: 'Ex: Presente, venda...',
};

/** Tipos em que faz sentido vincular um investimento de origem. */
export function incomeTypeSupportsInvestmentLink(type: IncomeType): boolean {
  return type === 'dividend' || type === 'investment_yield';
}

export function isValidIncomeType(value: string): value is IncomeType {
  return (INCOME_TYPES as string[]).includes(value);
}
