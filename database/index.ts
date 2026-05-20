import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('finance.db');

db.execSync(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    initialBalance REAL NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    accountId INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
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
`);

try {
  db.execSync(
    'ALTER TABLE accounts ADD COLUMN initialBalance REAL NOT NULL DEFAULT 0'
  );
} catch {
  // already migrated
}

export default db;
