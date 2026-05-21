import db from '@/database';
import { getCategory } from '@/services/category-services';
import type { Category } from '@/types/categories';

type UsageRow = {
  categoryId: number;
  cnt: number;
  lastUsed: string;
};

/**
 * Categorias mais usadas em despesas (conta + cartão), para atalhos no lançamento rápido.
 */
export function getFrequentCategories(limit = 6): Category[] {
  const rows = db.getAllSync<UsageRow>(
    `SELECT categoryId, COUNT(*) AS cnt, MAX(lastUsed) AS lastUsed
     FROM (
       SELECT categoryId, createdAt AS lastUsed
       FROM transactions
       WHERE categoryId IS NOT NULL AND transactionType = 'expense'
       UNION ALL
       SELECT categoryId, purchaseDate AS lastUsed
       FROM credit_transactions
       WHERE categoryId IS NOT NULL
     )
     GROUP BY categoryId
     ORDER BY cnt DESC, lastUsed DESC
     LIMIT ?`,
    [limit]
  );

  const result: Category[] = [];
  for (const row of rows) {
    const cat = getCategory(row.categoryId);
    if (cat?.active) result.push(cat);
  }
  return result;
}
