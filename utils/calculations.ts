import { Loan, LoanPayment, AmortizationEntry, Transaction, Asset } from '../types';

export function calculateEMI(principal: number, annualRate: number, termMonths: number): number {
  if (annualRate === 0) return principal / termMonths;
  const r = annualRate / 12 / 100;
  const emi = (principal * r * Math.pow(1 + r, termMonths)) / (Math.pow(1 + r, termMonths) - 1);
  return Math.round(emi * 100) / 100;
}

export function generateAmortizationSchedule(
  loan: Loan,
  paidPayments: LoanPayment[]
): AmortizationEntry[] {
  const r = loan.interest_rate / 12 / 100;
  const emi = loan.emi_amount;
  const startDate = new Date(loan.start_date);
  const schedule: AmortizationEntry[] = [];
  let balance = loan.principal;

  for (let i = 1; i <= loan.term_months; i++) {
    const date = new Date(startDate);
    date.setMonth(startDate.getMonth() + i - 1);
    const dateStr = date.toISOString().split('T')[0];

    const interestForMonth = balance * r;
    const principalForMonth = emi - interestForMonth;
    balance = Math.max(0, balance - principalForMonth);

    const isPaid = paidPayments.some(p => p.payment_date.startsWith(dateStr.slice(0, 7)));

    schedule.push({
      month: i,
      date: dateStr,
      emi,
      principal: Math.round(principalForMonth * 100) / 100,
      interest: Math.round(interestForMonth * 100) / 100,
      balance: Math.round(balance * 100) / 100,
      isPaid,
    });
  }

  return schedule;
}

export function calcEquity(loan: Loan): number {
  return loan.property_value - loan.outstanding_principal;
}

export function calcEquityPercent(loan: Loan): number {
  if (loan.property_value === 0) return 0;
  return (calcEquity(loan) / loan.property_value) * 100;
}

export function calcDTI(totalMonthlyEMI: number, monthlyIncome: number): number {
  if (monthlyIncome === 0) return 0;
  return (totalMonthlyEMI / monthlyIncome) * 100;
}

export function calcLiquidityRatio(availableCash: number, monthlyLiabilities: number): number {
  if (monthlyLiabilities === 0) return availableCash > 0 ? 999 : 0;
  return availableCash / monthlyLiabilities;
}

export function calcNetWorth(
  transactions: Transaction[],
  loans: Loan[],
  assets: Asset[],
  currencyRates: Record<string, number>
): {
  cash: number;
  propertyEquity: number;
  stockValue: number;
  cryptoValue: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
} {
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const cash = Math.max(0, totalIncome - totalExpenses);

  const propertyEquity = loans.reduce((s, l) => s + calcEquity(l), 0);

  const toUSD = (amount: number, currency: string) => {
    const rate = currencyRates[currency] ?? 1;
    const usdRate = currencyRates['USD'] ?? 1;
    return (amount / rate) * usdRate;
  };

  const stockValue = assets
    .filter(a => a.type === 'stock')
    .reduce((s, a) => s + toUSD(a.quantity * a.avg_buy_price, a.currency), 0);

  const cryptoValue = assets
    .filter(a => a.type === 'crypto')
    .reduce((s, a) => s + toUSD(a.quantity * a.avg_buy_price, a.currency), 0);

  const totalLiabilities = loans.reduce((s, l) => s + l.outstanding_principal, 0);
  const totalAssets = cash + propertyEquity + stockValue + cryptoValue;
  const netWorth = totalAssets - totalLiabilities;

  return { cash, propertyEquity, stockValue, cryptoValue, totalAssets, totalLiabilities, netWorth };
}

export function calcConcentrationRisk(
  cash: number,
  propertyEquity: number,
  stockValue: number,
  cryptoValue: number,
  totalAssets: number
): Record<string, number> {
  if (totalAssets === 0) return {};
  return {
    'Cash': (cash / totalAssets) * 100,
    'Real Estate': (propertyEquity / totalAssets) * 100,
    'Stocks': (stockValue / totalAssets) * 100,
    'Crypto': (cryptoValue / totalAssets) * 100,
  };
}

export function getMonthlyTotals(
  transactions: Transaction[],
  month: number,
  year: number
): { income: number; expense: number; balance: number } {
  const filtered = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  });
  const income = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense };
}

export function formatCurrency(amount: number, currency = 'AED'): string {
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function getDTIStatus(dti: number): { label: string; color: string } {
  if (dti < 30) return { label: 'Healthy', color: '#00D4AA' };
  if (dti < 43) return { label: 'Moderate', color: '#FFB74D' };
  return { label: 'High Risk', color: '#FF4F5E' };
}

export function getLiquidityStatus(ratio: number): { label: string; color: string } {
  if (ratio >= 2) return { label: 'Strong', color: '#00D4AA' };
  if (ratio >= 1) return { label: 'Adequate', color: '#FFB74D' };
  return { label: 'Low', color: '#FF4F5E' };
}
