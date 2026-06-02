import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('finance.db');

db.execSync(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    initialBalance REAL NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL,
    accountType TEXT NOT NULL DEFAULT 'transactional'
      CHECK(accountType IN ('transactional', 'yield_account')),
    yieldType TEXT CHECK(yieldType IN ('cdi_percent', 'fixed_annual')),
    percentageOfCDI REAL,
    fixedAnnualRate REAL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    accountId INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    transactionType TEXT NOT NULL DEFAULT 'expense'
      CHECK(transactionType IN (
        'expense', 'income', 'transfer', 'invoice_payment',
        'investment_yield', 'investment_deposit', 'investment_withdrawal'
      )),
    affectsAnalytics INTEGER NOT NULL DEFAULT 1,
    amount REAL NOT NULL,
    description TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    investmentId INTEGER,
    incomeType TEXT CHECK(incomeType IN (
      'salary', 'investment_yield', 'dividend', 'cashback', 'refund', 'other'
    )),
    FOREIGN KEY (accountId) REFERENCES accounts(id),
    FOREIGN KEY (investmentId) REFERENCES investments(id)
  );

  CREATE TABLE IF NOT EXISTS credit_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT,
    creditLimit REAL NOT NULL,
    accountId INTEGER NOT NULL,
    closingDay INTEGER NOT NULL,
    dueDay INTEGER NOT NULL,
    color TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (accountId) REFERENCES accounts(id)
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    creditCardId INTEGER NOT NULL,
    competence TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed', 'paid')),
    dueDate TEXT NOT NULL,
    paidAt TEXT,
    paymentTransactionId INTEGER,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (creditCardId) REFERENCES credit_cards(id),
    FOREIGN KEY (paymentTransactionId) REFERENCES transactions(id),
    UNIQUE(creditCardId, competence)
  );

  CREATE TABLE IF NOT EXISTS credit_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    creditCardId INTEGER NOT NULL,
    invoiceId INTEGER NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    purchaseDate TEXT NOT NULL,
    installmentGroupId TEXT NOT NULL,
    installmentNumber INTEGER NOT NULL,
    totalInstallments INTEGER NOT NULL,
    notes TEXT,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (creditCardId) REFERENCES credit_cards(id),
    FOREIGN KEY (invoiceId) REFERENCES invoices(id)
  );

  CREATE TABLE IF NOT EXISTS investment_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS financial_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS investments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('fixed_income', 'fii')),
    subtype TEXT,
    initialValue REAL NOT NULL,
    startDate TEXT NOT NULL,
    notes TEXT,
    createdAt TEXT NOT NULL,
    rateType TEXT CHECK(rateType IN ('cdi_percent', 'fixed_annual')),
    cdiPercent REAL,
    fixedAnnualRate REAL,
    manualCurrentValue REAL,
    ticker TEXT,
    quantity REAL,
    averagePrice REAL,
    currentQuote REAL,
    monthlyDividend REAL,
    institution TEXT,
    maturityDate TEXT,
    maturityBehavior TEXT DEFAULT 'manual_redemption'
      CHECK(maturityBehavior IN ('auto_credit', 'manual_redemption')),
    defaultDestinationAccountId INTEGER,
    realizedYield REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active'
      CHECK(status IN ('active', 'matured', 'redeemed')),
    FOREIGN KEY (defaultDestinationAccountId) REFERENCES accounts(id)
  );

  CREATE TABLE IF NOT EXISTS investment_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    investmentId INTEGER NOT NULL,
    date TEXT NOT NULL,
    value REAL NOT NULL,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (investmentId) REFERENCES investments(id)
  );

  CREATE TABLE IF NOT EXISTS recurring_bill_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    billType TEXT NOT NULL CHECK(billType IN ('fixed', 'variable')),
    defaultAmount REAL,
    recurrence TEXT NOT NULL CHECK(recurrence IN ('monthly', 'yearly', 'none')),
    dueDay INTEGER NOT NULL,
    accountId INTEGER,
    remindersEnabled INTEGER NOT NULL DEFAULT 1,
    reminderDaysBefore INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (accountId) REFERENCES accounts(id)
  );

  CREATE TABLE IF NOT EXISTS recurring_bill_instances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    templateId INTEGER NOT NULL,
    competence TEXT NOT NULL,
    amount REAL NOT NULL,
    dueDate TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK(status IN ('pending', 'paid', 'overdue')),
    paidAt TEXT,
    notes TEXT,
    transactionId INTEGER,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (templateId) REFERENCES recurring_bill_templates(id),
    FOREIGN KEY (transactionId) REFERENCES transactions(id),
    UNIQUE(templateId, competence)
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT,
    isSystem INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS spending_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    categoryId INTEGER,
    monthlyLimit REAL NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (categoryId) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS monthly_budget_plan (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    mode TEXT NOT NULL DEFAULT 'savings_goal'
      CHECK(mode IN ('savings_goal', 'variable_cap')),
    monthlyIncome REAL NOT NULL DEFAULT 0,
    fixedExpenses REAL NOT NULL DEFAULT 0,
    targetAmount REAL NOT NULL DEFAULT 0,
    useActualIncome INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 0,
    updatedAt TEXT NOT NULL
  );
`);

db.runSync(
  `INSERT OR IGNORE INTO investment_settings (key, value) VALUES ('cdi_annual_rate', '0.1415')`
);

try {
  db.execSync(
    'ALTER TABLE accounts ADD COLUMN initialBalance REAL NOT NULL DEFAULT 0'
  );
} catch {
  // already migrated
}

const accountMigrations = [
  `ALTER TABLE accounts ADD COLUMN accountType TEXT NOT NULL DEFAULT 'transactional'`,
  'ALTER TABLE accounts ADD COLUMN yieldType TEXT',
  'ALTER TABLE accounts ADD COLUMN percentageOfCDI REAL',
  'ALTER TABLE accounts ADD COLUMN fixedAnnualRate REAL',
];

for (const sql of accountMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

const transactionMigrations = [
  `ALTER TABLE transactions ADD COLUMN transactionType TEXT NOT NULL DEFAULT 'expense'`,
  `ALTER TABLE transactions ADD COLUMN affectsAnalytics INTEGER NOT NULL DEFAULT 1`,
];

for (const sql of transactionMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

// Alinha tipos legados e marca pagamentos de fatura (não são gasto analítico).
db.runSync(
  `UPDATE transactions SET transactionType = 'income' WHERE type = 'income' AND transactionType = 'expense'`
);
db.runSync(
  `UPDATE transactions SET transactionType = 'invoice_payment', affectsAnalytics = 0
   WHERE id IN (
     SELECT paymentTransactionId FROM invoices
     WHERE paymentTransactionId IS NOT NULL
   )`
);

const categoryMigrations = [
  'ALTER TABLE transactions ADD COLUMN categoryId INTEGER REFERENCES categories(id)',
  'ALTER TABLE credit_transactions ADD COLUMN categoryId INTEGER REFERENCES categories(id)',
  'ALTER TABLE recurring_bill_templates ADD COLUMN defaultCategoryId INTEGER REFERENCES categories(id)',
];

const statementImportMigrations = [
  'ALTER TABLE credit_transactions ADD COLUMN createdByStatementImport INTEGER NOT NULL DEFAULT 0',
  `ALTER TABLE invoices ADD COLUMN source TEXT NOT NULL DEFAULT 'manual'
     CHECK(source IN ('manual', 'statement_import'))`,
];

for (const sql of statementImportMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

const invoicePartialPaymentMigrations = [
  'ALTER TABLE invoices ADD COLUMN amountPaid REAL NOT NULL DEFAULT 0',
];

for (const sql of invoicePartialPaymentMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

try {
  db.runSync(
    `UPDATE invoices SET amountPaid = (
       SELECT amount FROM transactions WHERE id = invoices.paymentTransactionId
     )
     WHERE paymentTransactionId IS NOT NULL AND COALESCE(amountPaid, 0) = 0`
  );
  db.runSync(
    `UPDATE invoices SET amountPaid = (
       SELECT COALESCE(SUM(amount), 0) FROM credit_transactions WHERE invoiceId = invoices.id
     )
     WHERE status = 'paid' AND paymentTransactionId IS NULL AND COALESCE(amountPaid, 0) = 0`
  );
} catch {
  // coluna amountPaid ainda ausente
}

// Marca faturas que já têm compras importadas (inclui importações antes da coluna source).
try {
  db.runSync(
    `UPDATE invoices SET source = 'statement_import'
     WHERE source = 'manual'
       AND id IN (
         SELECT DISTINCT invoiceId FROM credit_transactions
         WHERE COALESCE(createdByStatementImport, 0) = 1
       )`
  );
} catch {
  // coluna source ainda ausente
}

const transferMigrations = [
  'ALTER TABLE transactions ADD COLUMN transferGroupId TEXT',
];

for (const sql of categoryMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

for (const sql of transferMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

db.execSync(`
  CREATE TABLE IF NOT EXISTS future_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    direction TEXT NOT NULL CHECK(direction IN ('income', 'expense')),
    projectionType TEXT NOT NULL
      CHECK(projectionType IN (
        'confirmed_future',
        'predicted_future',
        'uncertain_future',
        'recurring_projection'
      )),
    amount REAL NOT NULL,
    description TEXT NOT NULL,
    scheduledDate TEXT NOT NULL,
    categoryId INTEGER,
    recurrence TEXT NOT NULL DEFAULT 'none'
      CHECK(recurrence IN ('none', 'monthly', 'yearly')),
    status TEXT NOT NULL DEFAULT 'projected'
      CHECK(status IN ('projected', 'realized', 'cancelled')),
    accountId INTEGER,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (categoryId) REFERENCES categories(id),
    FOREIGN KEY (accountId) REFERENCES accounts(id)
  );
`);

db.execSync(`
  CREATE TABLE IF NOT EXISTS recurring_bill_skipped_competences (
    templateId INTEGER NOT NULL,
    competence TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    PRIMARY KEY (templateId, competence),
    FOREIGN KEY (templateId) REFERENCES recurring_bill_templates(id)
  );
`);

const investmentMigrations = [
  'ALTER TABLE investments ADD COLUMN institution TEXT',
  `ALTER TABLE investments ADD COLUMN maturityDate TEXT`,
  `ALTER TABLE investments ADD COLUMN maturityBehavior TEXT DEFAULT 'manual_redemption'`,
  'ALTER TABLE investments ADD COLUMN defaultDestinationAccountId INTEGER',
  'ALTER TABLE investments ADD COLUMN realizedYield REAL NOT NULL DEFAULT 0',
  `ALTER TABLE investments ADD COLUMN status TEXT NOT NULL DEFAULT 'active'`,
  'ALTER TABLE transactions ADD COLUMN investmentId INTEGER REFERENCES investments(id)',
];

for (const sql of investmentMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

function ensureIncomeTypeColumn() {
  try {
    db.execSync(
      `ALTER TABLE transactions ADD COLUMN incomeType TEXT CHECK(incomeType IN (
        'salary', 'investment_yield', 'dividend', 'cashback', 'refund', 'other'
      ))`
    );
  } catch {
    // already exists
  }
}

ensureIncomeTypeColumn();

// Expande tipos de transação para movimentações de investimento.
try {
  db.execSync(`
    PRAGMA foreign_keys = OFF;
    BEGIN IMMEDIATE;

    CREATE TABLE IF NOT EXISTS transactions_investment_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      accountId INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      transactionType TEXT NOT NULL DEFAULT 'expense'
        CHECK(transactionType IN (
          'expense', 'income', 'transfer', 'invoice_payment',
          'investment_yield', 'investment_deposit', 'investment_withdrawal'
        )),
      affectsAnalytics INTEGER NOT NULL DEFAULT 1,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      categoryId INTEGER,
      transferGroupId TEXT,
      investmentId INTEGER,
      incomeType TEXT CHECK(incomeType IN (
        'salary', 'investment_yield', 'dividend', 'cashback', 'refund', 'other'
      )),
      FOREIGN KEY (accountId) REFERENCES accounts(id),
      FOREIGN KEY (investmentId) REFERENCES investments(id)
    );

    INSERT INTO transactions_investment_types (
      id, accountId, type, transactionType, affectsAnalytics, amount,
      description, createdAt, categoryId, transferGroupId, investmentId, incomeType
    )
    SELECT
      id, accountId, type, transactionType, affectsAnalytics, amount,
      description, createdAt, categoryId, transferGroupId, investmentId, incomeType
    FROM transactions;

    DROP TABLE transactions;
    ALTER TABLE transactions_investment_types RENAME TO transactions;

    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
} catch {
  // already migrated or fresh install uses CREATE TABLE above
}

// Rebuild antigo omitia incomeType — garante coluna após migração de investimentos.
ensureIncomeTypeColumn();

// Entradas legadas sem classificação → outras entradas.
try {
  db.runSync(
    `UPDATE transactions SET incomeType = 'other'
     WHERE transactionType = 'income' AND incomeType IS NULL`
  );
} catch {
  // coluna ainda ausente em banco muito antigo — ignorado até próximo boot
}

const billSettlementMigrations = [
  `ALTER TABLE recurring_bill_instances ADD COLUMN paymentSettlementType TEXT
     CHECK(paymentSettlementType IN ('cash', 'debit_account', 'pix', 'bank_transfer', 'credit_card'))`,
  'ALTER TABLE recurring_bill_instances ADD COLUMN creditCardId INTEGER REFERENCES credit_cards(id)',
  'ALTER TABLE recurring_bill_instances ADD COLUMN installmentGroupId TEXT',
];

for (const sql of billSettlementMigrations) {
  try {
    db.execSync(sql);
  } catch {
    // already migrated
  }
}

// Pagamentos legados via conta → débito em conta.
try {
  db.runSync(
    `UPDATE recurring_bill_instances
     SET paymentSettlementType = 'debit_account'
     WHERE status = 'paid'
       AND transactionId IS NOT NULL
       AND paymentSettlementType IS NULL`
  );
} catch {
  // colunas ainda ausentes
}

db.execSync(`
  CREATE TABLE IF NOT EXISTS financial_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
`);

/** Índices de performance — idempotentes (Fase 1.1). */
db.execSync(`
  CREATE INDEX IF NOT EXISTS idx_transactions_account_created
    ON transactions(accountId, createdAt DESC);

  CREATE INDEX IF NOT EXISTS idx_transactions_created
    ON transactions(createdAt DESC);

  CREATE INDEX IF NOT EXISTS idx_transactions_analytics
    ON transactions(createdAt, transactionType, affectsAnalytics);

  CREATE INDEX IF NOT EXISTS idx_transactions_category
    ON transactions(categoryId) WHERE categoryId IS NOT NULL;

  CREATE INDEX IF NOT EXISTS idx_credit_tx_invoice
    ON credit_transactions(invoiceId);

  CREATE INDEX IF NOT EXISTS idx_credit_tx_card_date
    ON credit_transactions(creditCardId, purchaseDate DESC);

  CREATE INDEX IF NOT EXISTS idx_invoices_card_status
    ON invoices(creditCardId, status);

  CREATE INDEX IF NOT EXISTS idx_invoices_due
    ON invoices(dueDate);

  CREATE INDEX IF NOT EXISTS idx_bill_instances_status_due
    ON recurring_bill_instances(status, dueDate);

  CREATE INDEX IF NOT EXISTS idx_bill_instances_template
    ON recurring_bill_instances(templateId, competence);

  CREATE TABLE IF NOT EXISTS daily_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL UNIQUE,
    totalAssets REAL NOT NULL,
    liquidAssets REAL NOT NULL,
    investmentsValue REAL NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_daily_snapshots_date
    ON daily_snapshots(date);

  CREATE TABLE IF NOT EXISTS financial_pending_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL
      CHECK(kind IN ('yield_account', 'fixed_income')),
    accountId INTEGER,
    investmentId INTEGER,
    lastUpdateAt TEXT NOT NULL,
    estimatedYield REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'open'
      CHECK(status IN ('open', 'completed')),
    createdAt TEXT NOT NULL,
    completedAt TEXT,
    completedTransactionId INTEGER,
    FOREIGN KEY (accountId) REFERENCES accounts(id),
    FOREIGN KEY (investmentId) REFERENCES investments(id)
  );

  CREATE INDEX IF NOT EXISTS idx_fin_pending_status
    ON financial_pending_items(status, lastUpdateAt);

  CREATE INDEX IF NOT EXISTS idx_fin_pending_account
    ON financial_pending_items(accountId)
    WHERE accountId IS NOT NULL;

  CREATE INDEX IF NOT EXISTS idx_fin_pending_investment
    ON financial_pending_items(investmentId)
    WHERE investmentId IS NOT NULL;
`);

export default db;
