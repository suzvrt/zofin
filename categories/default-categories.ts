import type { DefaultCategorySeed } from '@/types/categories';

/** Categorias padrão inseridas na primeira execução. */
export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  { name: 'Alimentação', icon: 'restaurant' },
  { name: 'Mercado', icon: 'shopping-cart' },
  { name: 'Transporte', icon: 'directions-car' },
  { name: 'Moradia', icon: 'home' },
  { name: 'Saúde', icon: 'local-hospital' },
  { name: 'Lazer', icon: 'sports-esports' },
  { name: 'Assinaturas', icon: 'subscriptions' },
  { name: 'Educação', icon: 'school' },
  { name: 'Trabalho', icon: 'work' },
  { name: 'Investimentos', icon: 'trending-up' },
  { name: 'Outros', icon: 'more-horiz' },
];
