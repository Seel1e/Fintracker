import * as SQLite from 'expo-sqlite';
import {
  Transaction,
  Budget,
  Loan,
  LoanPayment,
  Reminder,
  Asset,
  CurrencyRates,
} from '../types';
import { calculateEMI } from '../utils/calculations';

let _db: SQLite.SQLiteDatabase | null = null;

function db(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('financeapp.db');
  }
  return _db;
}

export function initializeDatabase(): void {
  const d = db();

  // expo-sqlite v55 requires one statement per runSync call
  d.runSync(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    note TEXT DEFAULT '',
    date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  d.runSync(`CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    monthly_limit REAL NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    UNIQUE(category, month, year)
  )`);

  d.runSync(`CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    property_value REAL NOT NULL,
    principal REAL NOT NULL,
    interest_rate REAL NOT NULL,
    term_months INTEGER NOT NULL,
    start_date TEXT NOT NULL,
    emi_amount REAL NOT NULL,
    outstanding_principal REAL NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  d.runSync(`CREATE TABLE IF NOT EXISTS loan_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    loan_id INTEGER NOT NULL,
    payment_date TEXT NOT NULL,
    emi_amount REAL NOT NULL,
    principal_paid REAL NOT NULL,
    interest_paid REAL NOT NULL,
    balance REAL NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
  )`);

  d.runSync(`CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    due_date TEXT NOT NULL,
    recurring INTEGER DEFAULT 0,
    frequency TEXT,
    notification_id TEXT,
    loan_id INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  d.runSync(`CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    quantity REAL NOT NULL,
    avg_buy_price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  d.runSync(`CREATE TABLE IF NOT EXISTS currency_rates (
    id INTEGER PRIMARY KEY,
    base TEXT NOT NULL,
    rates_json TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
  )`);
}

// ─── Transactions ────────────────────────────────────────────────────────────

export function insertTransaction(
  type: string,
  amount: number,
  category: string,
  note: string,
  date: string
): number {
  const result = db().runSync(
    'INSERT INTO transactions (type, amount, category, note, date) VALUES (?, ?, ?, ?, ?)',
    type, amount, category, note, date
  );
  return result.lastInsertRowId;
}

export function getAllTransactions(): Transaction[] {
  return db().getAllSync('SELECT * FROM transactions ORDER BY date DESC, created_at DESC') as Transaction[];
}

export function getTransactionsByMonth(month: number, year: number): Transaction[] {
  const monthStr = String(month).padStart(2, '0');
  return db().getAllSync(
    "SELECT * FROM transactions WHERE strftime('%m', date) = ? AND strftime('%Y', date) = ? ORDER BY date DESC",
    monthStr, String(year)
  ) as Transaction[];
}

export function deleteTransaction(id: number): void {
  db().runSync('DELETE FROM transactions WHERE id = ?', id);
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

export function upsertBudget(
  category: string,
  monthly_limit: number,
  month: number,
  year: number
): void {
  db().runSync(
    `INSERT INTO budgets (category, monthly_limit, month, year)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(category, month, year) DO UPDATE SET monthly_limit = excluded.monthly_limit`,
    category, monthly_limit, month, year
  );
}

export function getBudgetsByMonth(month: number, year: number): Budget[] {
  return db().getAllSync(
    'SELECT * FROM budgets WHERE month = ? AND year = ?',
    month, year
  ) as Budget[];
}

export function deleteBudget(id: number): void {
  db().runSync('DELETE FROM budgets WHERE id = ?', id);
}

// ─── Loans ───────────────────────────────────────────────────────────────────

export function insertLoan(
  name: string,
  property_value: number,
  principal: number,
  interest_rate: number,
  term_months: number,
  start_date: string
): number {
  const emi = calculateEMI(principal, interest_rate, term_months);
  const result = db().runSync(
    `INSERT INTO loans (name, property_value, principal, interest_rate, term_months, start_date, emi_amount, outstanding_principal)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    name, property_value, principal, interest_rate, term_months, start_date, emi, principal
  );
  return result.lastInsertRowId;
}

export function getAllLoans(): Loan[] {
  return db().getAllSync('SELECT * FROM loans ORDER BY created_at DESC') as Loan[];
}

export function updateLoanOutstanding(id: number, outstanding: number): void {
  db().runSync('UPDATE loans SET outstanding_principal = ? WHERE id = ?', outstanding, id);
}

export function deleteLoan(id: number): void {
  db().runSync('DELETE FROM loans WHERE id = ?', id);
}

export function insertLoanPayment(
  loan_id: number,
  payment_date: string,
  emi_amount: number,
  principal_paid: number,
  interest_paid: number,
  balance: number
): void {
  db().runSync(
    `INSERT INTO loan_payments (loan_id, payment_date, emi_amount, principal_paid, interest_paid, balance)
     VALUES (?, ?, ?, ?, ?, ?)`,
    loan_id, payment_date, emi_amount, principal_paid, interest_paid, balance
  );
  updateLoanOutstanding(loan_id, balance);
}

export function getPaymentsByLoan(loan_id: number): LoanPayment[] {
  return db().getAllSync(
    'SELECT * FROM loan_payments WHERE loan_id = ? ORDER BY payment_date ASC',
    loan_id
  ) as LoanPayment[];
}

// ─── Reminders ───────────────────────────────────────────────────────────────

export function insertReminder(
  title: string,
  type: string,
  due_date: string,
  recurring: number,
  frequency: string | null,
  notification_id: string | null,
  loan_id: number | null
): number {
  const result = db().runSync(
    `INSERT INTO reminders (title, type, due_date, recurring, frequency, notification_id, loan_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    title, type, due_date, recurring, frequency, notification_id, loan_id
  );
  return result.lastInsertRowId;
}

export function getAllReminders(): Reminder[] {
  return db().getAllSync('SELECT * FROM reminders ORDER BY due_date ASC') as Reminder[];
}

export function updateReminderNotificationId(id: number, notification_id: string): void {
  db().runSync('UPDATE reminders SET notification_id = ? WHERE id = ?', notification_id, id);
}

export function deleteReminder(id: number): void {
  db().runSync('DELETE FROM reminders WHERE id = ?', id);
}

// ─── Assets ──────────────────────────────────────────────────────────────────

export function insertAsset(
  name: string,
  type: string,
  quantity: number,
  avg_buy_price: number,
  currency: string
): number {
  const result = db().runSync(
    'INSERT INTO assets (name, type, quantity, avg_buy_price, currency) VALUES (?, ?, ?, ?, ?)',
    name, type, quantity, avg_buy_price, currency
  );
  return result.lastInsertRowId;
}

export function getAllAssets(): Asset[] {
  return db().getAllSync('SELECT * FROM assets ORDER BY created_at DESC') as Asset[];
}

export function updateAsset(id: number, quantity: number, avg_buy_price: number): void {
  db().runSync(
    'UPDATE assets SET quantity = ?, avg_buy_price = ? WHERE id = ?',
    quantity, avg_buy_price, id
  );
}

export function deleteAsset(id: number): void {
  db().runSync('DELETE FROM assets WHERE id = ?', id);
}

// ─── Currency ────────────────────────────────────────────────────────────────

export function saveCurrencyRates(base: string, rates: Record<string, number>): void {
  db().runSync(
    `INSERT INTO currency_rates (id, base, rates_json, updated_at)
     VALUES (1, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET base = excluded.base, rates_json = excluded.rates_json, updated_at = excluded.updated_at`,
    base, JSON.stringify(rates)
  );
}

export function getCurrencyRates(): CurrencyRates | null {
  const row = db().getFirstSync('SELECT * FROM currency_rates WHERE id = 1') as any;
  if (!row) return null;
  return {
    base: row.base,
    rates: JSON.parse(row.rates_json),
    updated_at: row.updated_at,
  };
}
