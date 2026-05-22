import db from '@/database';
import type { Category, CategoryIcon, CategoryInput } from '@/types/categories';

type CategoryRow = {
  id: number;
  name: string;
  icon: string | null;
  isSystem: number;
  active: number;
  createdAt: string;
};

function mapRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    icon: (row.icon as CategoryIcon | null) ?? null,
    isSystem: row.isSystem === 1,
    active: row.active === 1,
    createdAt: row.createdAt,
  };
}

export function getCategories(options?: {
  activeOnly?: boolean;
  includeInactive?: boolean;
}): Category[] {
  const activeOnly = options?.activeOnly ?? true;
  const where = activeOnly && !options?.includeInactive ? 'WHERE active = 1' : '';
  const rows = db.getAllSync<CategoryRow>(
    `SELECT * FROM categories ${where} ORDER BY isSystem DESC, name ASC`
  );
  return rows.map(mapRow);
}

export function getCategory(id: number): Category | null {
  const row = db.getFirstSync<CategoryRow>('SELECT * FROM categories WHERE id = ?', [
    id,
  ]);
  return row ? mapRow(row) : null;
}

let categoryMapCache: Map<number, Category> | null = null;

/** Limpa o cache após mutações em categorias ou restore de backup. */
export function invalidateCategoryMapCache(): void {
  categoryMapCache = null;
}

export function getCategoryMap(): Map<number, Category> {
  if (!categoryMapCache) {
    const map = new Map<number, Category>();
    for (const cat of getCategories({ activeOnly: false })) {
      map.set(cat.id, cat);
    }
    categoryMapCache = map;
  }
  return categoryMapCache;
}

export function createCategory(input: CategoryInput): number {
  const name = input.name.trim();
  if (!name) throw new Error('Nome da categoria é obrigatório.');

  const duplicate = db.getFirstSync<{ id: number }>(
    'SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND active = 1',
    [name]
  );
  if (duplicate) throw new Error('Já existe uma categoria com este nome.');

  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO categories (name, icon, isSystem, active, createdAt)
     VALUES (?, ?, 0, 1, ?)`,
    [name, input.icon ?? null, createdAt]
  );
  invalidateCategoryMapCache();
  return result.lastInsertRowId;
}

export function updateCategory(id: number, input: CategoryInput): void {
  const existing = getCategory(id);
  if (!existing) throw new Error('Categoria não encontrada.');
  if (existing.isSystem) throw new Error('Categorias do sistema não podem ser renomeadas.');

  const name = input.name.trim();
  if (!name) throw new Error('Nome da categoria é obrigatório.');

  db.runSync('UPDATE categories SET name = ?, icon = ? WHERE id = ?', [
    name,
    input.icon ?? null,
    id,
  ]);
  invalidateCategoryMapCache();
}

export function setCategoryActive(id: number, active: boolean): void {
  const existing = getCategory(id);
  if (!existing) throw new Error('Categoria não encontrada.');
  db.runSync('UPDATE categories SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
  invalidateCategoryMapCache();
}
