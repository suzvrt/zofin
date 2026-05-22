import db from '@/database';
import { DEFAULT_CATEGORIES } from '@/categories/default-categories';
import { invalidateCategoryMapCache } from '@/services/category-services/categories';

export function seedDefaultCategories(): void {
  const existing = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM categories WHERE isSystem = 1'
  );
  if (existing && existing.count > 0) return;

  const createdAt = new Date().toISOString();
  db.withTransactionSync(() => {
    for (const cat of DEFAULT_CATEGORIES) {
      db.runSync(
        `INSERT INTO categories (name, icon, isSystem, active, createdAt)
         VALUES (?, ?, 1, 1, ?)`,
        [cat.name, cat.icon, createdAt]
      );
    }
  });
  invalidateCategoryMapCache();
}
