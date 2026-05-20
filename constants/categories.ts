export const INCOME_CATEGORIES = [
  'Salary',
  'Business',
  'Rent Income',
  'Investment Returns',
  'Freelance',
  'Bonus',
  'Other Income',
];

export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Housing / Rent',
  'Transportation',
  'Utilities',
  'Healthcare',
  'Entertainment',
  'Shopping',
  'Education',
  'EMI / Loan',
  'Insurance',
  'Travel',
  'Groceries',
  'Other',
];

export const ALL_EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;

export const CURRENCIES = ['AED', 'USD', 'INR', 'EUR'] as const;
export type Currency = typeof CURRENCIES[number];
