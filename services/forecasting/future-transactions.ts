import db from '@/database';
import {
  getHorizonEndDate,
  isOnOrAfterToday,
  isWithinHorizon,
} from '@/services/forecasting/horizon';
import type {
  FutureRecurrence,
  FutureTransaction,
  FutureTransactionDirection,
  FutureTransactionInput,
  FutureTransactionStatus,
  ProjectionType,
} from '@/types/forecasting';

type FutureRow = {
  id: number;
  direction: FutureTransactionDirection;
  projectionType: ProjectionType;
  amount: number;
  description: string;
  scheduledDate: string;
  categoryId: number | null;
  categoryName: string | null;
  recurrence: FutureRecurrence;
  status: FutureTransactionStatus;
  accountId: number | null;
  createdAt: string;
};

function mapRow(row: FutureRow): FutureTransaction {
  return {
    id: row.id,
    direction: row.direction,
    projectionType: row.projectionType,
    amount: row.amount,
    description: row.description,
    scheduledDate: row.scheduledDate,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? undefined,
    recurrence: row.recurrence,
    status: row.status,
    accountId: row.accountId,
    createdAt: row.createdAt,
  };
}

const SELECT_BASE = `
  SELECT
    f.*,
    c.name AS categoryName
  FROM future_transactions f
  LEFT JOIN categories c ON c.id = f.categoryId
`;

export function listFutureTransactions(
  status: FutureTransactionStatus = 'projected'
): FutureTransaction[] {
  const rows = db.getAllSync<FutureRow>(
    `${SELECT_BASE}
     WHERE f.status = ?
     ORDER BY f.scheduledDate ASC, f.id ASC`,
    [status]
  );
  return rows.map(mapRow);
}

export function getFutureTransaction(id: number): FutureTransaction | null {
  const row = db.getFirstSync<FutureRow>(`${SELECT_BASE} WHERE f.id = ?`, [id]);
  return row ? mapRow(row) : null;
}

function validateInput(input: FutureTransactionInput): void {
  if (!input.description.trim()) {
    throw new Error('Informe uma descrição.');
  }
  if (input.amount <= 0) {
    throw new Error('O valor deve ser maior que zero.');
  }
  if (!input.scheduledDate) {
    throw new Error('Informe a data prevista.');
  }
  if (!isOnOrAfterToday(input.scheduledDate)) {
    throw new Error('A data deve ser hoje ou no futuro.');
  }
  const horizonEnd = getHorizonEndDate();
  if (!isWithinHorizon(input.scheduledDate, horizonEnd)) {
    throw new Error('A data deve estar dentro do horizonte de projeção (até 6 meses).');
  }
}

export function createFutureTransaction(input: FutureTransactionInput): FutureTransaction {
  validateInput(input);
  const now = new Date().toISOString();

  const result = db.runSync(
    `INSERT INTO future_transactions (
      direction, projectionType, amount, description, scheduledDate,
      categoryId, recurrence, status, accountId, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'projected', ?, ?)`,
    [
      input.direction,
      input.projectionType,
      input.amount,
      input.description.trim(),
      input.scheduledDate,
      input.categoryId ?? null,
      input.recurrence ?? 'none',
      input.accountId ?? null,
      now,
    ]
  );

  const created = getFutureTransaction(Number(result.lastInsertRowId));
  if (!created) throw new Error('Falha ao criar projeção.');
  return created;
}

export function updateFutureTransaction(
  id: number,
  input: Partial<FutureTransactionInput>
): FutureTransaction {
  const existing = getFutureTransaction(id);
  if (!existing) throw new Error('Projeção não encontrada.');
  if (existing.status !== 'projected') {
    throw new Error('Apenas projeções ativas podem ser editadas.');
  }

  const merged: FutureTransactionInput = {
    direction: input.direction ?? existing.direction,
    projectionType: input.projectionType ?? existing.projectionType,
    amount: input.amount ?? existing.amount,
    description: input.description ?? existing.description,
    scheduledDate: input.scheduledDate ?? existing.scheduledDate,
    categoryId: input.categoryId !== undefined ? input.categoryId : existing.categoryId,
    recurrence: input.recurrence ?? existing.recurrence,
    accountId: input.accountId !== undefined ? input.accountId : existing.accountId,
  };
  validateInput(merged);

  db.runSync(
    `UPDATE future_transactions SET
      direction = ?,
      projectionType = ?,
      amount = ?,
      description = ?,
      scheduledDate = ?,
      categoryId = ?,
      recurrence = ?,
      accountId = ?
     WHERE id = ?`,
    [
      merged.direction,
      merged.projectionType,
      merged.amount,
      merged.description.trim(),
      merged.scheduledDate,
      merged.categoryId ?? null,
      merged.recurrence ?? 'none',
      merged.accountId ?? null,
      id,
    ]
  );

  const updated = getFutureTransaction(id);
  if (!updated) throw new Error('Falha ao atualizar projeção.');
  return updated;
}

export function cancelFutureTransaction(id: number): void {
  db.runSync(
    `UPDATE future_transactions SET status = 'cancelled' WHERE id = ? AND status = 'projected'`,
    [id]
  );
}

export function deleteFutureTransaction(id: number): void {
  db.runSync(`DELETE FROM future_transactions WHERE id = ?`, [id]);
}
