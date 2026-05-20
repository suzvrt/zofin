import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('finance.db');

// DEV ONLY: uncomment the line below to wipe the DB and reset the schema
// db.execSync('DROP TABLE IF EXISTS transactions; DROP TABLE IF EXISTS accounts;');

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
`);

// Migration: add initialBalance for installs with the old schema
try {
  db.execSync(
    'ALTER TABLE accounts ADD COLUMN initialBalance REAL NOT NULL DEFAULT 0'
  );
} catch {
  // Column already exists — safe to ignore
}

export default db;
