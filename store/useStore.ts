import { create } from 'zustand';
import {
  Transaction, Budget, Loan, LoanPayment, Reminder, Asset, CurrencyRates,
} from '../types';
import * as DB from '../database/db';

interface FinanceStore {
  transactions: Transaction[];
  budgets: Budget[];
  loans: Loan[];
  loanPayments: Record<number, LoanPayment[]>;
  reminders: Reminder[];
  assets: Asset[];
  currencyRates: CurrencyRates | null;

  loadAll: () => void;
  loadTransactions: () => void;
  addTransaction: (type: string, amount: number, category: string, note: string, date: string) => void;
  deleteTransaction: (id: number) => void;

  loadBudgets: (month: number, year: number) => void;
  upsertBudget: (category: string, limit: number, month: number, year: number) => void;
  deleteBudget: (id: number) => void;

  loadLoans: () => void;
  addLoan: (name: string, propertyValue: number, principal: number, rate: number, termMonths: number, startDate: string) => void;
  deleteLoan: (id: number) => void;
  loadLoanPayments: (loanId: number) => void;
  addLoanPayment: (loanId: number, date: string, emi: number, principalPaid: number, interestPaid: number, balance: number) => void;

  loadReminders: () => void;
  addReminder: (title: string, type: string, dueDate: string, recurring: number, frequency: string | null, notificationId: string | null, loanId: number | null) => number;
  updateReminderNotifId: (id: number, notifId: string) => void;
  deleteReminder: (id: number) => void;

  loadAssets: () => void;
  addAsset: (name: string, type: string, quantity: number, avgBuyPrice: number, currency: string) => void;
  updateAsset: (id: number, quantity: number, avgBuyPrice: number) => void;
  deleteAsset: (id: number) => void;

  loadCurrencyRates: () => void;
  saveCurrencyRates: (base: string, rates: Record<string, number>) => void;
}

export const useStore = create<FinanceStore>((set, get) => ({
  transactions: [],
  budgets: [],
  loans: [],
  loanPayments: {},
  reminders: [],
  assets: [],
  currencyRates: null,

  loadAll: () => {
    const now = new Date();
    get().loadTransactions();
    get().loadBudgets(now.getMonth() + 1, now.getFullYear());
    get().loadLoans();
    get().loadReminders();
    get().loadAssets();
    get().loadCurrencyRates();
  },

  loadTransactions: () => {
    const transactions = DB.getAllTransactions();
    set({ transactions });
  },

  addTransaction: (type, amount, category, note, date) => {
    DB.insertTransaction(type, amount, category, note, date);
    get().loadTransactions();
  },

  deleteTransaction: (id) => {
    DB.deleteTransaction(id);
    get().loadTransactions();
  },

  loadBudgets: (month, year) => {
    const budgets = DB.getBudgetsByMonth(month, year);
    set({ budgets });
  },

  upsertBudget: (category, limit, month, year) => {
    DB.upsertBudget(category, limit, month, year);
    get().loadBudgets(month, year);
  },

  deleteBudget: (id) => {
    DB.deleteBudget(id);
    const now = new Date();
    get().loadBudgets(now.getMonth() + 1, now.getFullYear());
  },

  loadLoans: () => {
    const loans = DB.getAllLoans();
    set({ loans });
  },

  addLoan: (name, propertyValue, principal, rate, termMonths, startDate) => {
    DB.insertLoan(name, propertyValue, principal, rate, termMonths, startDate);
    get().loadLoans();
  },

  deleteLoan: (id) => {
    DB.deleteLoan(id);
    get().loadLoans();
  },

  loadLoanPayments: (loanId) => {
    const payments = DB.getPaymentsByLoan(loanId);
    set(state => ({ loanPayments: { ...state.loanPayments, [loanId]: payments } }));
  },

  addLoanPayment: (loanId, date, emi, principalPaid, interestPaid, balance) => {
    DB.insertLoanPayment(loanId, date, emi, principalPaid, interestPaid, balance);
    get().loadLoanPayments(loanId);
    get().loadLoans();
  },

  loadReminders: () => {
    const reminders = DB.getAllReminders();
    set({ reminders });
  },

  addReminder: (title, type, dueDate, recurring, frequency, notificationId, loanId) => {
    const id = DB.insertReminder(title, type, dueDate, recurring, frequency, notificationId, loanId);
    get().loadReminders();
    return id;
  },

  updateReminderNotifId: (id, notifId) => {
    DB.updateReminderNotificationId(id, notifId);
    get().loadReminders();
  },

  deleteReminder: (id) => {
    DB.deleteReminder(id);
    get().loadReminders();
  },

  loadAssets: () => {
    const assets = DB.getAllAssets();
    set({ assets });
  },

  addAsset: (name, type, quantity, avgBuyPrice, currency) => {
    DB.insertAsset(name, type, quantity, avgBuyPrice, currency);
    get().loadAssets();
  },

  updateAsset: (id, quantity, avgBuyPrice) => {
    DB.updateAsset(id, quantity, avgBuyPrice);
    get().loadAssets();
  },

  deleteAsset: (id) => {
    DB.deleteAsset(id);
    get().loadAssets();
  },

  loadCurrencyRates: () => {
    const rates = DB.getCurrencyRates();
    set({ currencyRates: rates });
  },

  saveCurrencyRates: (base, rates) => {
    DB.saveCurrencyRates(base, rates);
    get().loadCurrencyRates();
  },
}));
