import db from '@/database';
import type { SpendingGoal, SpendingGoalInput } from '@/types/budgeting';

type GoalRow = {
  id: number;
  categoryId: number | null;
  monthlyLimit: number;
  active: number;
  createdAt: string;
  categoryName?: string | null;
};

function mapRow(row: GoalRow): SpendingGoal {
  return {
    id: row.id,
    categoryId: row.categoryId,
    monthlyLimit: row.monthlyLimit,
    active: row.active === 1,
    createdAt: row.createdAt,
    categoryName: row.categoryName ?? undefined,
  };
}

export function getSpendingGoals(activeOnly = true): SpendingGoal[] {
  const rows = db.getAllSync<GoalRow>(
    `SELECT g.*, c.name AS categoryName
     FROM spending_goals g
     LEFT JOIN categories c ON c.id = g.categoryId
     ${activeOnly ? 'WHERE g.active = 1' : ''}
     ORDER BY g.categoryId IS NULL DESC, c.name ASC`
  );
  return rows.map(mapRow);
}

export function getSpendingGoal(id: number): SpendingGoal | null {
  const row = db.getFirstSync<GoalRow>(
    `SELECT g.*, c.name AS categoryName
     FROM spending_goals g
     LEFT JOIN categories c ON c.id = g.categoryId
     WHERE g.id = ?`,
    [id]
  );
  return row ? mapRow(row) : null;
}

function assertNoDuplicateGoal(categoryId: number | null, excludeId?: number): void {
  let existing: { id: number } | null;
  if (categoryId == null) {
    existing = db.getFirstSync<{ id: number }>(
      excludeId != null
        ? `SELECT id FROM spending_goals
           WHERE active = 1 AND categoryId IS NULL AND id != ?`
        : `SELECT id FROM spending_goals WHERE active = 1 AND categoryId IS NULL`,
      excludeId != null ? [excludeId] : []
    );
  } else {
    existing = db.getFirstSync<{ id: number }>(
      excludeId != null
        ? `SELECT id FROM spending_goals
           WHERE active = 1 AND categoryId = ? AND id != ?`
        : `SELECT id FROM spending_goals WHERE active = 1 AND categoryId = ?`,
      excludeId != null ? [categoryId, excludeId] : [categoryId]
    );
  }
  if (existing) {
    throw new Error(
      categoryId == null
        ? 'Já existe uma meta global ativa.'
        : 'Já existe uma meta ativa para esta categoria.'
    );
  }
}

export function createSpendingGoal(input: SpendingGoalInput): number {
  if (input.monthlyLimit <= 0) throw new Error('Valor da meta deve ser maior que zero.');

  const categoryId = input.categoryId ?? null;
  if (categoryId != null) {
    const cat = db.getFirstSync<{ id: number }>(
      'SELECT id FROM categories WHERE id = ? AND active = 1',
      [categoryId]
    );
    if (!cat) throw new Error('Categoria inválida.');
  }

  assertNoDuplicateGoal(categoryId);

  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO spending_goals (categoryId, monthlyLimit, active, createdAt)
     VALUES (?, ?, ?, ?)`,
    [categoryId, input.monthlyLimit, input.active !== false ? 1 : 0, createdAt]
  );
  return result.lastInsertRowId;
}

export function updateSpendingGoal(id: number, input: SpendingGoalInput): void {
  const existing = getSpendingGoal(id);
  if (!existing) throw new Error('Meta não encontrada.');
  if (input.monthlyLimit <= 0) throw new Error('Valor da meta deve ser maior que zero.');

  const categoryId = input.categoryId ?? null;
  if (categoryId != null) {
    const cat = db.getFirstSync<{ id: number }>(
      'SELECT id FROM categories WHERE id = ? AND active = 1',
      [categoryId]
    );
    if (!cat) throw new Error('Categoria inválida.');
  }

  if (input.active !== false) {
    assertNoDuplicateGoal(categoryId, id);
  }

  db.runSync(
    `UPDATE spending_goals SET categoryId = ?, monthlyLimit = ?, active = ? WHERE id = ?`,
    [categoryId, input.monthlyLimit, input.active !== false ? 1 : 0, id]
  );
}

export function setSpendingGoalActive(id: number, active: boolean): void {
  const existing = getSpendingGoal(id);
  if (!existing) throw new Error('Meta não encontrada.');

  if (active) {
    assertNoDuplicateGoal(existing.categoryId, id);
  }

  db.runSync('UPDATE spending_goals SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
}

export function deleteSpendingGoal(id: number): void {
  db.runSync('DELETE FROM spending_goals WHERE id = ?', [id]);
}
