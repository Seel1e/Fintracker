import React, { useState, useMemo, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  FlatList, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { useStore } from '../../store/useStore';
import { getMonthlyTotals, formatCurrency } from '../../utils/calculations';
import AddTransactionModal from '../../components/AddTransactionModal';
import AddBudgetModal from '../../components/AddBudgetModal';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function LedgerScreen() {
  const { transactions, budgets, deleteTransaction, deleteBudget, loadBudgets } = useStore();
  const [tab, setTab] = useState<'transactions' | 'budgets'>('transactions');
  const [showTxnModal, setShowTxnModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  useEffect(() => {
    loadBudgets(month, year);
  }, [month, year]);

  const { income, expense, balance } = getMonthlyTotals(transactions, month, year);

  const filteredTxns = useMemo(
    () => transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    }),
    [transactions, month, year]
  );

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }

  function nextMonth() {
    const nowM = now.getMonth() + 1;
    const nowY = now.getFullYear();
    if (year > nowY || (year === nowY && month >= nowM)) return;
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  function confirmDeleteTxn(id: number) {
    Alert.alert('Delete Transaction', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTransaction(id) },
    ]);
  }

  const budgetWithSpend = budgets.map(b => {
    const spent = filteredTxns
      .filter(t => t.type === 'expense' && t.category === b.category)
      .reduce((s, t) => s + t.amount, 0);
    return { ...b, spent };
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Ledger</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => tab === 'transactions' ? setShowTxnModal(true) : setShowBudgetModal(true)}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Month Selector */}
      <View style={styles.monthRow}>
        <TouchableOpacity onPress={prevMonth} style={styles.monthArrow}>
          <Ionicons name="chevron-back" size={20} color={COLORS.textSub} />
        </TouchableOpacity>
        <Text style={styles.monthText}>{MONTHS[month - 1]} {year}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.monthArrow}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSub} />
        </TouchableOpacity>
      </View>

      {/* Summary Row */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Income</Text>
          <Text style={[styles.summaryValue, { color: COLORS.income }]}>{formatCurrency(income)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Expense</Text>
          <Text style={[styles.summaryValue, { color: COLORS.expense }]}>{formatCurrency(expense)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Balance</Text>
          <Text style={[styles.summaryValue, { color: balance >= 0 ? COLORS.accent : COLORS.danger }]}>{formatCurrency(Math.abs(balance))}</Text>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabRow}>
        {(['transactions', 'budgets'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'transactions' ? (
        <FlatList
          data={filteredTxns}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
          ListEmptyComponent={() => (
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No transactions for {MONTHS[month - 1]}</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View style={styles.txnRow}>
              <View style={[styles.txnIcon, { backgroundColor: item.type === 'income' ? COLORS.accentFaint : COLORS.dangerFaint }]}>
                <Ionicons name={item.type === 'income' ? 'arrow-down' : 'arrow-up'} size={14} color={item.type === 'income' ? COLORS.accent : COLORS.danger} />
              </View>
              <View style={styles.txnInfo}>
                <Text style={styles.txnCategory}>{item.category}</Text>
                <Text style={styles.txnMeta}>{item.date}{item.note ? ` · ${item.note}` : ''}</Text>
              </View>
              <Text style={[styles.txnAmount, { color: item.type === 'income' ? COLORS.accent : COLORS.danger }]}>
                {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
              </Text>
              <TouchableOpacity onPress={() => confirmDeleteTxn(item.id)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          )}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}>
          {budgetWithSpend.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="pie-chart-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No budgets set</Text>
              <Text style={styles.emptySubText}>Tap + to set a monthly budget</Text>
            </View>
          ) : (
            budgetWithSpend.map(b => {
              const pct = Math.min(100, (b.spent / b.monthly_limit) * 100);
              const over = b.spent > b.monthly_limit;
              return (
                <View key={b.id} style={styles.budgetCard}>
                  <View style={styles.budgetTop}>
                    <Text style={styles.budgetCategory}>{b.category}</Text>
                    <TouchableOpacity onPress={() => deleteBudget(b.id)}>
                      <Ionicons name="trash-outline" size={15} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.budgetProgress}>
                    <View style={[styles.budgetBar, { width: `${pct}%` as any, backgroundColor: over ? COLORS.danger : pct > 80 ? COLORS.warning : COLORS.accent }]} />
                  </View>
                  <View style={styles.budgetBottom}>
                    <Text style={[styles.budgetSpent, over && { color: COLORS.danger }]}>
                      {formatCurrency(b.spent)} spent
                    </Text>
                    <Text style={styles.budgetLimit}>of {formatCurrency(b.monthly_limit)}</Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      <AddTransactionModal visible={showTxnModal} onClose={() => setShowTxnModal(false)} />
      <AddBudgetModal visible={showBudgetModal} onClose={() => setShowBudgetModal(false)} month={month} year={year} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, marginBottom: 16 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  addBtn: { width: 40, height: 40, backgroundColor: COLORS.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  monthArrow: { padding: 8 },
  monthText: { color: COLORS.text, fontSize: 16, fontWeight: '600', marginHorizontal: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: COLORS.card, marginHorizontal: 20, borderRadius: 14, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  summaryItem: { alignItems: 'center' },
  summaryLabel: { color: COLORS.textMuted, fontSize: 11 },
  summaryValue: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  tabRow: { flexDirection: 'row', marginHorizontal: 20, backgroundColor: COLORS.card, borderRadius: 12, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSub, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  txnRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  txnIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  txnInfo: { flex: 1 },
  txnCategory: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
  txnMeta: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },
  txnAmount: { fontWeight: '700', fontSize: 13, marginRight: 8 },
  deleteBtn: { padding: 4 },
  empty: { alignItems: 'center', paddingTop: 60, paddingBottom: 40 },
  emptyText: { color: COLORS.textMuted, marginTop: 12, fontSize: 15 },
  emptySubText: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  budgetCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  budgetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  budgetCategory: { color: COLORS.text, fontWeight: '600', fontSize: 14 },
  budgetProgress: { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  budgetBar: { height: '100%', borderRadius: 4 },
  budgetBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetSpent: { color: COLORS.textSub, fontSize: 12, fontWeight: '600' },
  budgetLimit: { color: COLORS.textMuted, fontSize: 12 },
});
