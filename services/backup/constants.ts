/** Versão do formato JSON de backup (não confundir com app version). */
export const BACKUP_FORMAT_VERSION = 1;

export const BACKUP_TABLES = [
  'accounts',
  'categories',
  'credit_cards',
  'investments',
  'recurring_bill_templates',
  'monthly_budget_plan',
  'transactions',
  'invoices',
  'credit_transactions',
  'recurring_bill_instances',
  'recurring_bill_skipped_competences',
  'investment_snapshots',
  'daily_snapshots',
  'future_transactions',
  'spending_goals',
  'investment_settings',
  'financial_settings',
] as const;

export type BackupTableName = (typeof BACKUP_TABLES)[number];

/** Filhos antes dos pais (respeita FKs com foreign_keys ON). */
export const BACKUP_DELETE_ORDER: readonly BackupTableName[] = [
  'credit_transactions',
  'recurring_bill_skipped_competences',
  'recurring_bill_instances',
  'investment_snapshots',
  'daily_snapshots',
  'future_transactions',
  'spending_goals',
  'invoices',
  'transactions',
  'credit_cards',
  'investments',
  'recurring_bill_templates',
  'monthly_budget_plan',
  'categories',
  'accounts',
  'investment_settings',
  'financial_settings',
];

/** Pais antes dos filhos. */
export const BACKUP_INSERT_ORDER: readonly BackupTableName[] = [
  'accounts',
  'categories',
  'credit_cards',
  'investments',
  'recurring_bill_templates',
  'monthly_budget_plan',
  'transactions',
  'invoices',
  'credit_transactions',
  'recurring_bill_instances',
  'recurring_bill_skipped_competences',
  'investment_snapshots',
  'daily_snapshots',
  'future_transactions',
  'spending_goals',
  'investment_settings',
  'financial_settings',
];

export const AUTOINCREMENT_TABLES: readonly BackupTableName[] = [
  'accounts',
  'categories',
  'credit_cards',
  'investments',
  'recurring_bill_templates',
  'transactions',
  'invoices',
  'credit_transactions',
  'recurring_bill_instances',
  'investment_snapshots',
  'daily_snapshots',
  'future_transactions',
  'spending_goals',
];

export const BACKUP_TABLE_LABELS: Record<BackupTableName, string> = {
  accounts: 'Contas',
  categories: 'Categorias',
  credit_cards: 'Cartões',
  investments: 'Investimentos',
  recurring_bill_templates: 'Contas recorrentes',
  monthly_budget_plan: 'Orçamento mensal',
  transactions: 'Lançamentos',
  invoices: 'Faturas',
  credit_transactions: 'Compras no crédito',
  recurring_bill_instances: 'Parcelas de contas',
  recurring_bill_skipped_competences: 'Competências ignoradas',
  investment_snapshots: 'Histórico de investimentos',
  daily_snapshots: 'Evolução patrimonial',
  future_transactions: 'Projeções futuras',
  spending_goals: 'Metas de gasto',
  investment_settings: 'Config. de investimentos',
  financial_settings: 'Config. financeiras',
};
