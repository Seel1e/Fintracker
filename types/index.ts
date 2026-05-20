export type TransactionType = 'income' | 'expense';
export type ReminderType = 'bill' | 'emi' | 'custom';
export type AssetType = 'stock' | 'crypto';
export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  date: string;
  created_at: string;
}

export interface Budget {
  id: number;
  category: string;
  monthly_limit: number;
  month: number;
  year: number;
}

export interface Loan {
  id: number;
  name: string;
  property_value: number;
  principal: number;
  interest_rate: number;
  term_months: number;
  start_date: string;
  emi_amount: number;
  outstanding_principal: number;
  created_at: string;
}

export interface LoanPayment {
  id: number;
  loan_id: number;
  payment_date: string;
  emi_amount: number;
  principal_paid: number;
  interest_paid: number;
  balance: number;
  created_at: string;
}

export interface AmortizationEntry {
  month: number;
  date: string;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
  isPaid: boolean;
}

export interface Reminder {
  id: number;
  title: string;
  type: ReminderType;
  due_date: string;
  recurring: number;
  frequency: string | null;
  notification_id: string | null;
  loan_id: number | null;
  created_at: string;
}

export interface Asset {
  id: number;
  name: string;
  type: AssetType;
  quantity: number;
  avg_buy_price: number;
  currency: string;
  created_at: string;
}

export interface CurrencyRates {
  base: string;
  rates: Record<string, number>;
  updated_at: string;
}
