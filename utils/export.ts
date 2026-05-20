import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Transaction, Loan, Asset, Reminder } from '../types';

function toCsv(headers: string[], rows: string[][]): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = headers.map(escape).join(',');
  const body = rows.map(r => r.map(escape).join(',')).join('\n');
  return `${header}\n${body}`;
}

export async function exportTransactions(transactions: Transaction[]): Promise<void> {
  const headers = ['Date', 'Type', 'Category', 'Amount', 'Note'];
  const rows = transactions.map(t => [
    t.date,
    t.type,
    t.category,
    t.amount.toFixed(2),
    t.note ?? '',
  ]);
  await writeAndShare('transactions.csv', toCsv(headers, rows));
}

export async function exportLoans(loans: Loan[]): Promise<void> {
  const headers = [
    'Name', 'Property Value', 'Principal', 'Interest Rate (%)',
    'Term (months)', 'EMI', 'Outstanding', 'Start Date',
  ];
  const rows = loans.map(l => [
    l.name,
    l.property_value.toFixed(2),
    l.principal.toFixed(2),
    l.interest_rate.toFixed(2),
    String(l.term_months),
    l.emi_amount.toFixed(2),
    l.outstanding_principal.toFixed(2),
    l.start_date,
  ]);
  await writeAndShare('loans.csv', toCsv(headers, rows));
}

export async function exportAssets(assets: Asset[]): Promise<void> {
  const headers = ['Name', 'Type', 'Quantity', 'Avg Buy Price', 'Currency', 'Total Value'];
  const rows = assets.map(a => [
    a.name,
    a.type,
    a.quantity.toString(),
    a.avg_buy_price.toFixed(2),
    a.currency,
    (a.quantity * a.avg_buy_price).toFixed(2),
  ]);
  await writeAndShare('assets.csv', toCsv(headers, rows));
}

export async function exportAll(
  transactions: Transaction[],
  loans: Loan[],
  assets: Asset[]
): Promise<void> {
  const txnSection = toCsv(
    ['Date', 'Type', 'Category', 'Amount', 'Note'],
    transactions.map(t => [t.date, t.type, t.category, t.amount.toFixed(2), t.note ?? ''])
  );
  const loanSection = toCsv(
    ['Name', 'Principal', 'Interest Rate', 'Term', 'EMI', 'Outstanding'],
    loans.map(l => [
      l.name, l.principal.toFixed(2), l.interest_rate.toFixed(2),
      String(l.term_months), l.emi_amount.toFixed(2), l.outstanding_principal.toFixed(2),
    ])
  );
  const assetSection = toCsv(
    ['Name', 'Type', 'Quantity', 'Avg Price', 'Currency'],
    assets.map(a => [a.name, a.type, a.quantity.toString(), a.avg_buy_price.toFixed(2), a.currency])
  );

  const full = `TRANSACTIONS\n${txnSection}\n\nLOANS\n${loanSection}\n\nASSETS\n${assetSection}`;
  await writeAndShare('financeapp_export.csv', full);
}

async function writeAndShare(filename: string, content: string): Promise<void> {
  const path = FileSystem.documentDirectory + filename;
  await FileSystem.writeAsStringAsync(path, content, { encoding: FileSystem.EncodingType.UTF8 });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: 'Export Data' });
  }
}
