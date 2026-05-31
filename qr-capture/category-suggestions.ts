import { getCategories } from '@/services/category-services/categories';

type CategorySuggestion = { id: number; name: string };

const MERCHANT_RULES: { keywords: string[]; categories: string[] }[] = [
  {
    keywords: [
      'supermercado',
      'mercado',
      'atacado',
      'padaria',
      'açougue',
      'acougue',
      'hortifruti',
      'guanabara',
      'carrefour',
      'extra',
      'pão de açúcar',
    ],
    categories: ['Mercado', 'Alimentação'],
  },
  {
    keywords: ['restaurante', 'lanchonete', 'pizzaria', 'bar ', 'café', 'cafe', 'ifood', 'burger'],
    categories: ['Alimentação'],
  },
  {
    keywords: ['posto', 'uber', '99', 'taxi', 'ônibus', 'metro', 'estacionamento'],
    categories: ['Transporte'],
  },
  {
    keywords: ['farmácia', 'farmacia', 'drogaria', 'hospital', 'clínica', 'clinica'],
    categories: ['Saúde'],
  },
  {
    keywords: ['netflix', 'spotify', 'assinatura', 'prime video', 'disney'],
    categories: ['Assinaturas'],
  },
  {
    keywords: ['cinema', 'teatro', 'ingresso', 'show'],
    categories: ['Lazer'],
  },
];

/**
 * Sugere categoria por palavras-chave — nunca aplica automaticamente.
 */
export function suggestCategoryFromMerchant(merchant: string): CategorySuggestion | null {
  const normalized = merchant.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  if (!normalized.trim()) return null;

  const categories = getCategories({ activeOnly: true });
  const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c]));

  for (const rule of MERCHANT_RULES) {
    if (!rule.keywords.some((kw) => normalized.includes(kw))) continue;

    for (const categoryName of rule.categories) {
      const match = byName.get(categoryName.toLowerCase());
      if (match) return { id: match.id, name: match.name };
    }
  }

  return null;
}
