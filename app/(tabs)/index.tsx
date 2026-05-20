import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { useStore } from '../../store/useStore';
import { getMonthlyTotals, formatCurrency } from '../../utils/calculations';
import AddTransactionModal from '../../components/AddTransactionModal';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function DashboardScreen() {
  const { transactions, loans, assets, currencyRates } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'income' | 'expense'>('income');

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const { income, expense, balance } = getMonthlyTotals(transactions, month, year);

  const totalOutstanding = loans.reduce((s, l) => s + l.outstanding_principal, 0);
  const totalEMI = loans.reduce((s, l) => s + l.emi_amount, 0);

  const rates = currencyRates?.rates ?? { USD: 1, AED: 3.6725, INR: 83.5, EUR: 0.92 };
  const totalAssetsUSD = assets.reduce((s, a) => {
    const r = rates[a.currency] ?? 1;
    return s + (a.quantity * a.avg_buy_price) / r;
  }, 0);
  const totalAssetsAED = totalAssetsUSD * (rates['AED'] ?? 3.6725);

  const recent = transactions.slice(0, 5);

  function openModal(type: 'income' | 'expense') {
    setModalType(type);
    setShowModal(true);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good {getGreeting()}</Text>
            <Text style={styles.period}>{MONTHS[month - 1]} {year}</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="shield-checkmark" size={22} color={COLORS.primary} />
          </View>
        </View>

        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Monthly Balance</Text>
          <Text style={[styles.balanceValue, { color: balance >= 0 ? COLORS.accent : COLORS.danger }]}>
            {formatCurrency(Math.abs(balance))}
          </Text>
          <Text style={styles.balanceSub}>{balance >= 0 ? 'Surplus this month' : 'Deficit this month'}</Text>

          <View style={styles.incExpRow}>
            <View style={styles.incExpItem}>
              <View style={[styles.incExpDot, { backgroundColor: COLORS.income }]} />
              <Text style={styles.incExpLabel}>Income</Text>
              <Text style={[styles.incExpValue, { color: COLORS.income }]}>{formatCurrency(income)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.incExpItem}>
              <View style={[styles.incExpDot, { backgroundColor: COLORS.expense }]} />
              <Text style={styles.incExpLabel}>Expenses</Text>
              <Text style={[styles.incExpValue, { color: COLORS.expense }]}>{formatCurrency(expense)}</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={[styles.qaBtn, { backgroundColor: COLORS.accentFaint, borderColor: COLORS.accent }]} onPress={() => openModal('income')}>
            <Ionicons name="add-circle" size={20} color={COLORS.accent} />
            <Text style={[styles.qaText, { color: COLORS.accent }]}>Add Income</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.qaBtn, { backgroundColor: COLORS.dangerFaint, borderColor: COLORS.danger }]} onPress={() => openModal('expense')}>
            <Ionicons name="remove-circle" size={20} color={COLORS.danger} />
            <Text style={[styles.qaText, { color: COLORS.danger }]}>Add Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Overview Cards */}
        <View style={styles.overviewRow}>
          <View style={[styles.overviewCard, { borderColor: COLORS.warning + '60' }]}>
            <Ionicons name="home" size={20} color={COLORS.warning} />
            <Text style={styles.overviewLabel}>Loan Outstanding</Text>
            <Text style={styles.overviewValue}>{formatCurrency(totalOutstanding)}</Text>
            <Text style={styles.overviewSub}>EMI: {formatCurrency(totalEMI)}/mo</Text>
          </View>
          <View style={[styles.overviewCard, { borderColor: COLORS.primary + '60' }]}>
            <Ionicons name="trending-up" size={20} color={COLORS.primary} />
            <Text style={styles.overviewLabel}>Portfolio Value</Text>
            <Text style={styles.overviewValue}>{formatCurrency(totalAssetsAED)}</Text>
            <Text style={styles.overviewSub}>{assets.length} asset{assets.length !== 1 ? 's' : ''}</Text>
          </View>
        </View>

        {/* Recent Transactions */}
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {recent.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={36} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
        ) : (
          recent.map(t => (
            <View key={t.id} style={styles.txnRow}>
              <View style={[styles.txnIcon, { backgroundColor: t.type === 'income' ? COLORS.accentFaint : COLORS.dangerFaint }]}>
                <Ionicons
                  name={t.type === 'income' ? 'arrow-down' : 'arrow-up'}
                  size={16}
                  color={t.type === 'income' ? COLORS.accent : COLORS.danger}
                />
              </View>
              <View style={styles.txnInfo}>
                <Text style={styles.txnCategory}>{t.category}</Text>
                <Text style={styles.txnDate}>{t.date}{t.note ? ` · ${t.note}` : ''}</Text>
              </View>
              <Text style={[styles.txnAmount, { color: t.type === 'income' ? COLORS.accent : COLORS.danger }]}>
                {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
              </Text>
            </View>
          ))
        )}
        <View style={{ height: 32 }} />
      </ScrollView>

      <AddTransactionModal visible={showModal} onClose={() => setShowModal(false)} defaultType={modalType} />
    </SafeAreaView>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flex: 1, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 20, marginBottom: 20 },
  greeting: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  period: { color: COLORS.textSub, fontSize: 13, marginTop: 2 },
  headerIcon: { width: 40, height: 40, backgroundColor: COLORS.primaryFaint, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  balanceCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  balanceLabel: { color: COLORS.textSub, fontSize: 13 },
  balanceValue: { fontSize: 34, fontWeight: '800', marginVertical: 4 },
  balanceSub: { color: COLORS.textMuted, fontSize: 12, marginBottom: 16 },
  incExpRow: { flexDirection: 'row', alignItems: 'center' },
  incExpItem: { flex: 1, alignItems: 'center' },
  incExpDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 4 },
  incExpLabel: { color: COLORS.textSub, fontSize: 11, marginBottom: 2 },
  incExpValue: { fontSize: 14, fontWeight: '700' },
  divider: { width: 1, height: 40, backgroundColor: COLORS.border, marginHorizontal: 8 },
  quickActions: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  qaBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  qaText: { fontWeight: '700', fontSize: 14 },
  overviewRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  overviewCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: 16, padding: 16, borderWidth: 1 },
  overviewLabel: { color: COLORS.textSub, fontSize: 11, marginTop: 8 },
  overviewValue: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginTop: 4 },
  overviewSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontWeight: '700', marginBottom: 12 },
  emptyCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 32, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyText: { color: COLORS.textMuted, marginTop: 8 },
  txnRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  txnIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txnInfo: { flex: 1 },
  txnCategory: { color: COLORS.text, fontWeight: '600', fontSize: 14 },
  txnDate: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  txnAmount: { fontWeight: '700', fontSize: 14 },
});
