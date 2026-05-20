import db from '@/database';
import type {
  RecurringBillTemplate,
  RecurringBillTemplateInput,
} from '@/types/recurring-bills';

type TemplateRow = {
  id: number;
  name: string;
  description: string | null;
  billType: 'fixed' | 'variable';
  defaultAmount: number | null;
  recurrence: 'monthly' | 'yearly' | 'none';
  dueDay: number;
  accountId: number | null;
  defaultCategoryId: number | null;
  remindersEnabled: number;
  reminderDaysBefore: number;
  active: number;
  createdAt: string;
  accountName?: string;
  defaultCategoryName?: string;
};

function mapRow(row: TemplateRow): RecurringBillTemplate {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    billType: row.billType,
    defaultAmount: row.defaultAmount,
    recurrence: row.recurrence,
    dueDay: row.dueDay,
    accountId: row.accountId,
    accountName: row.accountName,
    defaultCategoryId: row.defaultCategoryId ?? null,
    defaultCategoryName: row.defaultCategoryName,
    remindersEnabled: row.remindersEnabled === 1,
    reminderDaysBefore: row.reminderDaysBefore,
    active: row.active === 1,
    createdAt: row.createdAt,
  };
}

export function getRecurringBillTemplates(activeOnly = false): RecurringBillTemplate[] {
  const rows = db.getAllSync<TemplateRow>(
    `SELECT t.*, a.name AS accountName, c.name AS defaultCategoryName
     FROM recurring_bill_templates t
     LEFT JOIN accounts a ON t.accountId = a.id
     LEFT JOIN categories c ON c.id = t.defaultCategoryId
     ${activeOnly ? 'WHERE t.active = 1' : ''}
     ORDER BY t.name ASC`
  );
  return rows.map(mapRow);
}

export function getRecurringBillTemplate(id: number): RecurringBillTemplate | null {
  const row = db.getFirstSync<TemplateRow>(
    `SELECT t.*, a.name AS accountName, c.name AS defaultCategoryName
     FROM recurring_bill_templates t
     LEFT JOIN accounts a ON t.accountId = a.id
     LEFT JOIN categories c ON c.id = t.defaultCategoryId
     WHERE t.id = ?`,
    [id]
  );
  return row ? mapRow(row) : null;
}

export function createRecurringBillTemplate(
  input: RecurringBillTemplateInput
): number {
  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO recurring_bill_templates
     (name, description, billType, defaultAmount, recurrence, dueDay, accountId,
      defaultCategoryId, remindersEnabled, reminderDaysBefore, active, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.description?.trim() || null,
      input.billType,
      input.defaultAmount ?? null,
      input.recurrence,
      input.dueDay,
      input.accountId ?? null,
      input.defaultCategoryId ?? null,
      input.remindersEnabled !== false ? 1 : 0,
      input.reminderDaysBefore ?? 1,
      input.active !== false ? 1 : 0,
      createdAt,
    ]
  );
  return result.lastInsertRowId;
}

export function updateRecurringBillTemplate(
  id: number,
  input: RecurringBillTemplateInput
): void {
  db.runSync(
    `UPDATE recurring_bill_templates SET
      name = ?, description = ?, billType = ?, defaultAmount = ?,
      recurrence = ?, dueDay = ?, accountId = ?, defaultCategoryId = ?,
      remindersEnabled = ?, reminderDaysBefore = ?, active = ?
     WHERE id = ?`,
    [
      input.name.trim(),
      input.description?.trim() || null,
      input.billType,
      input.defaultAmount ?? null,
      input.recurrence,
      input.dueDay,
      input.accountId ?? null,
      input.defaultCategoryId ?? null,
      input.remindersEnabled !== false ? 1 : 0,
      input.reminderDaysBefore ?? 1,
      input.active !== false ? 1 : 0,
      id,
    ]
  );
}

export function deleteRecurringBillTemplate(id: number): void {
  const pending = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM recurring_bill_instances
     WHERE templateId = ? AND status != 'paid'`,
    [id]
  );
  if (pending && pending.count > 0) {
    throw new Error('Existem contas pendentes neste template. Pague ou remova-as antes.');
  }
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM recurring_bill_instances WHERE templateId = ?', [id]);
    db.runSync(
      'DELETE FROM recurring_bill_skipped_competences WHERE templateId = ?',
      [id]
    );
    db.runSync('DELETE FROM recurring_bill_templates WHERE id = ?', [id]);
  });
}
