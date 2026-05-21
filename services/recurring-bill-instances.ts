import db from '@/database';
import {
  cancelBillInstanceReminder,
  scheduleBillInstanceReminder,
} from '@/notification-services/notification-service';
import type { PaymentSettlementType } from '@/constants/payment-settlement';
import {
  revertCreditCardBillSettlement,
  settleRecurringBillInstance,
} from '@/services/financial/bill-settlement';
import { getRecurringBillTemplate } from '@/services/recurring-bill-templates';
import type {
  PayRecurringBillOptions,
  RecurringBillInstance,
  RecurringBillInstanceStatus,
  RecurringBillsDashboard,
  RecurringBillTemplate,
} from '@/types/recurring-bills';
import {
  getCompetencesToGenerate,
  getDueDateForBill,
  resolveInstanceStatus,
} from '@/utils/recurrence-helpers';

type InstanceRow = {
  id: number;
  templateId: number;
  competence: string;
  amount: number;
  dueDate: string;
  status: RecurringBillInstanceStatus;
  paidAt: string | null;
  notes: string | null;
  transactionId: number | null;
  paymentSettlementType?: PaymentSettlementType | null;
  creditCardId?: number | null;
  creditCardName?: string | null;
  installmentGroupId?: string | null;
  createdAt: string;
  templateName?: string;
  billType?: 'fixed' | 'variable';
  accountId?: number | null;
};

const INSTANCE_SELECT = `SELECT i.*, t.name AS templateName, t.billType, t.accountId,
  t.defaultCategoryId, cc.name AS creditCardName
  FROM recurring_bill_instances i
  JOIN recurring_bill_templates t ON i.templateId = t.id
  LEFT JOIN credit_cards cc ON cc.id = i.creditCardId`;

function enrichInstance(row: InstanceRow): RecurringBillInstance {
  const displayStatus = resolveInstanceStatus(row.status, row.dueDate);
  return { ...row, displayStatus };
}

export function getRecurringBillInstance(id: number): RecurringBillInstance | null {
  const row = db.getFirstSync<InstanceRow>(
    `${INSTANCE_SELECT} WHERE i.id = ?`,
    [id]
  );
  return row ? enrichInstance(row) : null;
}

export function getInstancesByTemplate(templateId: number): RecurringBillInstance[] {
  const rows = db.getAllSync<InstanceRow>(
    `${INSTANCE_SELECT} WHERE i.templateId = ?
     ORDER BY i.competence DESC`,
    [templateId]
  );
  return rows.map(enrichInstance);
}

export function getRecurringBillsDashboard(): RecurringBillsDashboard {
  syncOverdueInstances();

  const all = db.getAllSync<InstanceRow>(
    `${INSTANCE_SELECT} WHERE t.active = 1 ORDER BY i.dueDate ASC`
  );

  const enriched = all.map(enrichInstance);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const upcoming = enriched.filter((i) => {
    if (i.displayStatus !== 'pending') return false;
    const due = new Date(i.dueDate);
    due.setHours(0, 0, 0, 0);
    return due >= today;
  });

  const overdue = enriched.filter((i) => i.displayStatus === 'overdue');

  const recentlyPaid = enriched
    .filter((i) => {
      if (i.status !== 'paid' || !i.paidAt) return false;
      return new Date(i.paidAt) >= thirtyDaysAgo;
    })
    .sort((a, b) => new Date(b.paidAt!).getTime() - new Date(a.paidAt!).getTime())
    .slice(0, 10);

  return { upcoming, overdue, recentlyPaid };
}

export function syncRecurringBillInstances(): void {
  const templates = db.getAllSync<RecurringBillTemplate & { id: number }>(
    `SELECT id, billType, defaultAmount, recurrence, dueDay, active
     FROM recurring_bill_templates WHERE active = 1`
  );

  for (const template of templates) {
    generateInstancesForTemplate(template.id);
  }
  syncOverdueInstances();
}

function generateInstancesForTemplate(templateId: number): void {
  const template = getRecurringBillTemplate(templateId);
  if (!template || !template.active) return;

  const competences = getCompetencesToGenerate(
    template.recurrence,
    template.dueDay
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const competence of competences) {
    const skipped = db.getFirstSync<{ templateId: number }>(
      `SELECT templateId FROM recurring_bill_skipped_competences
       WHERE templateId = ? AND competence = ?`,
      [templateId, competence]
    );
    if (skipped) continue;

    const existing = db.getFirstSync<{ id: number }>(
      `SELECT id FROM recurring_bill_instances
       WHERE templateId = ? AND competence = ?`,
      [templateId, competence]
    );
    if (existing) continue;

    const amount =
      template.billType === 'fixed' && template.defaultAmount != null
        ? template.defaultAmount
        : template.defaultAmount ?? 0;

    const dueDate = getDueDateForBill(
      competence,
      template.dueDay,
      template.recurrence
    );
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    if (due < today) continue;
    const createdAt = new Date().toISOString();

    const result = db.runSync(
      `INSERT INTO recurring_bill_instances
       (templateId, competence, amount, dueDate, status, createdAt)
       VALUES (?, ?, ?, ?, 'pending', ?)`,
      [templateId, competence, amount, dueDate, createdAt]
    );

    const instance = getRecurringBillInstance(result.lastInsertRowId);
    if (instance) {
      void scheduleBillInstanceReminder(instance, template);
    }
  }
}

export function syncOverdueInstances(): void {
  const pending = db.getAllSync<InstanceRow>(
    `SELECT * FROM recurring_bill_instances WHERE status = 'pending'`
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const row of pending) {
    const due = new Date(row.dueDate);
    due.setHours(0, 0, 0, 0);
    if (due < today) {
      db.runSync(
        `UPDATE recurring_bill_instances SET status = 'overdue' WHERE id = ?`,
        [row.id]
      );
    }
  }
}

export function updateInstanceAmount(id: number, amount: number): void {
  const instance = getRecurringBillInstance(id);
  if (!instance) throw new Error('Conta não encontrada.');
  if (instance.status === 'paid') throw new Error('Conta já paga.');
  if (instance.billType !== 'variable') {
    throw new Error('Apenas contas variáveis permitem editar o valor.');
  }
  if (amount <= 0) throw new Error('Valor inválido.');

  db.runSync('UPDATE recurring_bill_instances SET amount = ? WHERE id = ?', [
    amount,
    id,
  ]);
}

export function updateInstanceNotes(id: number, notes: string | null): void {
  db.runSync('UPDATE recurring_bill_instances SET notes = ? WHERE id = ?', [
    notes?.trim() || null,
    id,
  ]);
}

export async function updateInstanceDueDate(
  id: number,
  dueDateIso: string
): Promise<void> {
  const instance = getRecurringBillInstance(id);
  if (!instance) throw new Error('Conta não encontrada.');
  if (instance.status === 'paid') throw new Error('Conta já paga.');

  const due = new Date(dueDateIso);
  due.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const status = due < today ? 'overdue' : 'pending';

  db.runSync(
    `UPDATE recurring_bill_instances SET dueDate = ?, status = ? WHERE id = ?`,
    [dueDateIso, status, id]
  );

  const template = getRecurringBillTemplate(instance.templateId);
  const updated = getRecurringBillInstance(id);
  if (template && updated) {
    await cancelBillInstanceReminder(id);
    if (template.remindersEnabled && updated.status !== 'paid') {
      await scheduleBillInstanceReminder(updated, template);
    }
  }
}

/**
 * Remove competência não paga (vencida ou futura).
 * Registra exclusão para o sync não recriar a instância. Não altera o template.
 */
export function deleteRecurringBillInstance(instanceId: number): void {
  const instance = getRecurringBillInstance(instanceId);
  if (!instance) throw new Error('Conta não encontrada.');
  if (instance.status === 'paid') {
    throw new Error(
      'Esta competência já foi paga. Use "Desfazer pagamento" para reverter.'
    );
  }

  const createdAt = new Date().toISOString();

  db.withTransactionSync(() => {
    db.runSync(
      `INSERT OR IGNORE INTO recurring_bill_skipped_competences
       (templateId, competence, createdAt) VALUES (?, ?, ?)`,
      [instance.templateId, instance.competence, createdAt]
    );
    db.runSync('DELETE FROM recurring_bill_instances WHERE id = ?', [instanceId]);
  });

  void cancelBillInstanceReminder(instanceId);
}

/** Desfaz pagamento de uma competência — não altera o template nem outras instâncias. */
export function revertRecurringBillInstancePayment(instanceId: number): void {
  const instance = getRecurringBillInstance(instanceId);
  if (!instance) throw new Error('Conta não encontrada.');
  if (instance.status !== 'paid') {
    throw new Error('Esta competência não está paga.');
  }

  if (instance.paymentSettlementType === 'credit_card') {
    revertCreditCardBillSettlement(instanceId);
    const template = getRecurringBillTemplate(instance.templateId);
    const updated = getRecurringBillInstance(instanceId);
    if (template?.remindersEnabled && updated) {
      void scheduleBillInstanceReminder(updated, template);
    }
    return;
  }

  if (instance.transactionId == null) {
    throw new Error('Pagamento vinculado não encontrado.');
  }
  revertRecurringBillPayment(instance.transactionId);
}

/** Desfaz pagamento de instância: restaura pendência e remove transação vinculada. */
export function revertRecurringBillPayment(transactionId: number): void {
  const instance = db.getFirstSync<{ id: number; templateId: number; dueDate: string }>(
    `SELECT id, templateId, dueDate FROM recurring_bill_instances WHERE transactionId = ?`,
    [transactionId]
  );
  if (!instance) {
    throw new Error('Conta recorrente vinculada não encontrada.');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(instance.dueDate);
  due.setHours(0, 0, 0, 0);
  const newStatus = due < today ? 'overdue' : 'pending';

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE recurring_bill_instances
       SET status = ?, paidAt = NULL, transactionId = NULL,
           paymentSettlementType = NULL, creditCardId = NULL, installmentGroupId = NULL
       WHERE id = ?`,
      [newStatus, instance.id]
    );
    db.runSync('DELETE FROM transactions WHERE id = ?', [transactionId]);
  });

  const template = getRecurringBillTemplate(instance.templateId);
  const updated = getRecurringBillInstance(instance.id);
  if (template?.remindersEnabled && updated) {
    void scheduleBillInstanceReminder(updated, template);
  }
}

export function payRecurringBillInstance(
  instanceId: number,
  options?: PayRecurringBillOptions | number
): void {
  const opts: PayRecurringBillOptions =
    typeof options === 'number' ? { accountId: options } : (options ?? {});

  const instance = getRecurringBillInstance(instanceId);
  if (!instance) throw new Error('Conta não encontrada.');
  if (instance.status === 'paid') throw new Error('Conta já está paga.');
  if (instance.amount <= 0) throw new Error('Informe o valor antes de pagar.');

  const template = getRecurringBillTemplate(instance.templateId);
  if (!template) throw new Error('Template não encontrado.');

  const settlementType: PaymentSettlementType =
    opts.settlementType ?? 'debit_account';

  const payAccountId =
    settlementType !== 'credit_card'
      ? (opts.accountId ?? template.accountId ?? instance.accountId ?? undefined)
      : undefined;

  if (settlementType !== 'credit_card' && !payAccountId) {
    throw new Error('Selecione uma conta para o pagamento.');
  }

  settleRecurringBillInstance({
    instanceId,
    templateName: template.name,
    competence: instance.competence,
    amount: instance.amount,
    settlementType,
    accountId: payAccountId,
    creditCardId: opts.creditCardId,
    categoryId: template.defaultCategoryId,
    purchaseDate: opts.purchaseDate ?? new Date().toISOString(),
    installments: opts.installments,
  });

  void cancelBillInstanceReminder(instanceId);
}

export async function rescheduleBillReminders(): Promise<void> {
  const pendingRows = db.getAllSync<InstanceRow>(
    `SELECT i.id FROM recurring_bill_instances i
     WHERE i.status IN ('pending', 'overdue')`
  );
  for (const row of pendingRows) {
    await cancelBillInstanceReminder(row.id);
  }

  const rows = db.getAllSync<InstanceRow>(
    `SELECT i.* FROM recurring_bill_instances i
     JOIN recurring_bill_templates t ON i.templateId = t.id
     WHERE t.active = 1 AND t.remindersEnabled = 1
       AND i.status IN ('pending', 'overdue')`
  );

  for (const row of rows) {
    const template = getRecurringBillTemplate(row.templateId);
    const instance = getRecurringBillInstance(row.id);
    if (template && instance) {
      await scheduleBillInstanceReminder(instance, template);
    }
  }
}

export function getInstanceStatusLabel(
  status: RecurringBillInstanceStatus
): string {
  const labels: Record<RecurringBillInstanceStatus, string> = {
    pending: 'Pendente',
    paid: 'Paga',
    overdue: 'Vencida',
  };
  return labels[status];
}
