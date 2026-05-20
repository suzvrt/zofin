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
      CHECK(transactionType IN ('expense', 'income', 'transfer', 'invoice_payment')),
    affectsAnalytics INTEGER NOT NULL DEFAULT 1,
    amount REAL NOT NULL,
    description TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    FOREIGN KEY (accountId) REFERENCES accounts(id)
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
    monthlyDividend REAL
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
  CREATE TABLE IF NOT EXISTS recurring_bill_skipped_competences (
    templateId INTEGER NOT NULL,
    competence TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    PRIMARY KEY (templateId, competence),
    FOREIGN KEY (templateId) REFERENCES recurring_bill_templates(id)
  );
`);

export default db;
