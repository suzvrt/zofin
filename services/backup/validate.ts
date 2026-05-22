import {
  BACKUP_FORMAT_VERSION,
  BACKUP_TABLE_LABELS,
  BACKUP_TABLES,
} from '@/services/backup/constants';
import type {
  AppBackupPayload,
  BackupRow,
  BackupSummary,
  BackupValidationResult,
} from '@/services/backup/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRowArray(value: unknown): value is BackupRow[] {
  return (
    Array.isArray(value) && value.every((row) => isRecord(row) && !Array.isArray(row))
  );
}

function buildSummary(tables: AppBackupPayload['tables']): BackupSummary {
  const summary = {} as BackupSummary;
  for (const table of BACKUP_TABLES) {
    summary[table] = tables[table]?.length ?? 0;
  }
  return summary;
}

function collectIds(rows: BackupRow[]): Set<number> {
  const ids = new Set<number>();
  for (const row of rows) {
    const id = row.id;
    if (typeof id === 'number' && Number.isInteger(id)) {
      ids.add(id);
    }
  }
  return ids;
}

function requireFk(
  label: string,
  rows: BackupRow[],
  field: string,
  allowed: Set<number>,
  optional = false
): string | null {
  for (const row of rows) {
    const raw = row[field];
    if (raw == null) {
      if (optional) continue;
      continue;
    }
    if (typeof raw !== 'number' || !Number.isInteger(raw)) {
      return `${label}: referência inválida em "${field}".`;
    }
    if (!allowed.has(raw)) {
      return `${label}: "${field}" aponta para id ${raw} inexistente no backup.`;
    }
  }
  return null;
}

function validateForeignKeys(tables: AppBackupPayload['tables']): string | null {
  const accountIds = collectIds(tables.accounts);
  const categoryIds = collectIds(tables.categories);
  const cardIds = collectIds(tables.credit_cards);
  const investmentIds = collectIds(tables.investments);
  const invoiceIds = collectIds(tables.invoices);
  const transactionIds = collectIds(tables.transactions);
  const templateIds = collectIds(tables.recurring_bill_templates);

  const checks: (string | null)[] = [
    requireFk('Lançamentos', tables.transactions, 'accountId', accountIds),
    requireFk('Lançamentos', tables.transactions, 'categoryId', categoryIds, true),
    requireFk('Lançamentos', tables.transactions, 'investmentId', investmentIds, true),
    requireFk('Cartões', tables.credit_cards, 'accountId', accountIds),
    requireFk('Faturas', tables.invoices, 'creditCardId', cardIds),
    requireFk('Faturas', tables.invoices, 'paymentTransactionId', transactionIds, true),
    requireFk('Compras no crédito', tables.credit_transactions, 'creditCardId', cardIds),
    requireFk('Compras no crédito', tables.credit_transactions, 'invoiceId', invoiceIds),
    requireFk(
      'Compras no crédito',
      tables.credit_transactions,
      'categoryId',
      categoryIds,
      true
    ),
    requireFk('Investimentos', tables.investments, 'defaultDestinationAccountId', accountIds, true),
    requireFk('Snapshots', tables.investment_snapshots, 'investmentId', investmentIds),
    requireFk('Contas recorrentes', tables.recurring_bill_templates, 'accountId', accountIds, true),
    requireFk(
      'Contas recorrentes',
      tables.recurring_bill_templates,
      'defaultCategoryId',
      categoryIds,
      true
    ),
    requireFk('Parcelas', tables.recurring_bill_instances, 'templateId', templateIds),
    requireFk('Parcelas', tables.recurring_bill_instances, 'transactionId', transactionIds, true),
    requireFk('Parcelas', tables.recurring_bill_instances, 'creditCardId', cardIds, true),
    requireFk(
      'Competências ignoradas',
      tables.recurring_bill_skipped_competences,
      'templateId',
      templateIds
    ),
    requireFk('Metas de gasto', tables.spending_goals, 'categoryId', categoryIds, true),
    requireFk('Projeções', tables.future_transactions, 'categoryId', categoryIds, true),
    requireFk('Projeções', tables.future_transactions, 'accountId', accountIds, true),
  ];

  for (const err of checks) {
    if (err) return err;
  }
  return null;
}

export function parseBackupJson(raw: string): unknown {
  return JSON.parse(raw) as unknown;
}

export function validateBackupPayload(data: unknown): BackupValidationResult {
  if (!isRecord(data)) {
    return { ok: false, error: 'O arquivo não é um backup JSON válido.' };
  }

  if (data.formatVersion !== BACKUP_FORMAT_VERSION) {
    return {
      ok: false,
      error: `Versão de backup não suportada (esperado ${BACKUP_FORMAT_VERSION}, recebido ${String(data.formatVersion)}).`,
    };
  }

  if (typeof data.exportedAt !== 'string' || !data.exportedAt) {
    return { ok: false, error: 'Campo "exportedAt" ausente ou inválido.' };
  }

  if (!isRecord(data.tables)) {
    return { ok: false, error: 'Campo "tables" ausente ou inválido.' };
  }

  const tables = {} as AppBackupPayload['tables'];

  for (const table of BACKUP_TABLES) {
    const rows = data.tables[table];
    if (rows === undefined) {
      return { ok: false, error: `Tabela "${table}" ausente no backup.` };
    }
    if (!isRowArray(rows)) {
      return { ok: false, error: `Tabela "${table}" deve ser uma lista de registros.` };
    }
    tables[table] = rows;
  }

  const fkError = validateForeignKeys(tables);
  if (fkError) {
    return { ok: false, error: fkError };
  }

  const payload: AppBackupPayload = {
    formatVersion: BACKUP_FORMAT_VERSION,
    appVersion: typeof data.appVersion === 'string' ? data.appVersion : 'desconhecida',
    exportedAt: data.exportedAt,
    tables,
  };

  return { ok: true, payload, summary: buildSummary(tables) };
}

export function formatBackupSummaryMessage(
  summary: BackupSummary,
  exportedAt: string
): string {
  const lines = BACKUP_TABLES.filter((table) => summary[table] > 0).map(
    (table) => `• ${BACKUP_TABLE_LABELS[table]}: ${summary[table]}`
  );

  const exportedLabel = new Date(exportedAt).toLocaleString('pt-BR');
  const body =
    lines.length > 0
      ? lines.join('\n')
      : 'O backup não contém registros.';

  return `Exportado em: ${exportedLabel}\n\n${body}\n\nIsso apaga todos os dados atuais do app e substitui pelo conteúdo do arquivo.`;
}
