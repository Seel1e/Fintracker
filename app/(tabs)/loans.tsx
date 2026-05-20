import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { useStore } from '../../store/useStore';
import { calcEquityPercent, formatCurrency } from '../../utils/calculations';
import AddLoanModal from '../../components/AddLoanModal';
import LogPaymentModal from '../../components/LogPaymentModal';
import AmortizationModal from '../../components/AmortizationModal';
import { Loan } from '../../types';

export default function LoansScreen() {
  const { loans, deleteLoan, loanPayments, loadLoanPayments } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showAmortModal, setShowAmortModal] = useState(false);

  const totalOutstanding = loans.reduce((s, l) => s + l.outstanding_principal, 0);
  const totalEMI = loans.reduce((s, l) => s + l.emi_amount, 0);
  const totalPropertyValue = loans.reduce((s, l) => s + l.property_value, 0);
  const totalEquity = loans.reduce((s, l) => s + (l.property_value - l.outstanding_principal), 0);

  function openLoanActions(loan: Loan) {
    loadLoanPayments(loan.id);
    setSelectedLoan(loan);
    Alert.alert(loan.name, 'What would you like to do?', [
      { text: 'Log EMI Payment', onPress: () => setShowPaymentModal(true) },
      { text: 'View Schedule', onPress: () => setShowAmortModal(true) },
      { text: 'Delete Loan', style: 'destructive', onPress: () => confirmDelete(loan) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function confirmDelete(loan: Loan) {
    Alert.alert('Delete Loan', `Delete "${loan.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteLoan(loan.id) },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Loans</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Outstanding</Text>
              <Text style={[styles.summaryValue, { color: COLORS.danger }]}>{formatCurrency(totalOutstanding)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total EMI/mo</Text>
              <Text style={[styles.summaryValue, { color: COLORS.warning }]}>{formatCurrency(totalEMI)}</Text>
            </View>
          </View>
          <View style={[styles.summaryRow, { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border }]}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Property</Text>
              <Text style={styles.summaryValue}>{formatCurrency(totalPropertyValue)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Your Equity</Text>
              <Text style={[styles.summaryValue, { color: COLORS.accent }]}>{formatCurrency(totalEquity)}</Text>
            </View>
          </View>
        </View>

        {loans.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="home-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No loans yet</Text>
            <Text style={styles.emptyText}>Add a property or investment loan to track EMIs and build equity.</Text>
          </View>
        ) : (
          loans.map(loan => {
            const equityPct = calcEquityPercent(loan);
            const paidPrincipal = loan.principal - loan.outstanding_principal;
            const paidPct = Math.min(100, (paidPrincipal / loan.principal) * 100);

            return (
              <TouchableOpacity key={loan.id} style={styles.loanCard} onPress={() => openLoanActions(loan)}>
                <View style={styles.loanTop}>
                  <View style={styles.loanIconWrap}>
                    <Ionicons name="home" size={20} color={COLORS.warning} />
                  </View>
                  <View style={styles.loanInfo}>
                    <Text style={styles.loanName}>{loan.name}</Text>
                    <Text style={styles.loanMeta}>{loan.interest_rate}% · {loan.term_months} months</Text>
                  </View>
                  <View style={styles.loanRight}>
                    <Text style={styles.loanEMI}>AED {loan.emi_amount.toFixed(0)}</Text>
                    <Text style={styles.loanEMILabel}>/month</Text>
                  </View>
                </View>

                <View style={styles.progressWrap}>
                  <View style={[styles.progressBar, { width: `${paidPct}%` as any }]} />
                </View>
                <Text style={styles.progressLabel}>{paidPct.toFixed(1)}% paid · {formatCurrency(loan.outstanding_principal)} remaining</Text>

                <View style={styles.loanStats}>
                  <View style={styles.loanStat}>
                    <Text style={styles.loanStatLabel}>Property Value</Text>
                    <Text style={styles.loanStatValue}>{formatCurrency(loan.property_value)}</Text>
                  </View>
                  <View style={styles.loanStat}>
                    <Text style={styles.loanStatLabel}>Your Equity</Text>
                    <Text style={[styles.loanStatValue, { color: COLORS.accent }]}>
                      {formatCurrency(loan.property_value - loan.outstanding_principal)} ({equityPct.toFixed(1)}%)
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <AddLoanModal visible={showAddModal} onClose={() => setShowAddModal(false)} />

      {selectedLoan && (
        <>
          <LogPaymentModal
            visible={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            loan={selectedLoan}
          />
          <AmortizationModal
            visible={showAmortModal}
            onClose={() => setShowAmortModal(false)}
            loan={selectedLoan}
            payments={loanPayments[selectedLoan.id] ?? []}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, marginBottom: 16 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  addBtn: { width: 40, height: 40, backgroundColor: COLORS.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  summaryCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around' },
  summaryItem: { alignItems: 'center' },
  summaryLabel: { color: COLORS.textMuted, fontSize: 11 },
  summaryValue: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginTop: 4 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', marginTop: 16 },
  emptyText: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  loanCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  loanTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  loanIconWrap: { width: 40, height: 40, backgroundColor: COLORS.warningFaint, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  loanInfo: { flex: 1 },
  loanName: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
  loanMeta: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  loanRight: { alignItems: 'flex-end' },
  loanEMI: { color: COLORS.warning, fontSize: 16, fontWeight: '700' },
  loanEMILabel: { color: COLORS.textMuted, fontSize: 10 },
  progressWrap: { height: 6, backgroundColor: COLORS.border, borderRadius: 3, overflow: 'hidden', marginBottom: 6 },
  progressBar: { height: '100%', backgroundColor: COLORS.accent, borderRadius: 3 },
  progressLabel: { color: COLORS.textMuted, fontSize: 11, marginBottom: 12 },
  loanStats: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  loanStat: {},
  loanStatLabel: { color: COLORS.textMuted, fontSize: 11 },
  loanStatValue: { color: COLORS.text, fontSize: 13, fontWeight: '600', marginTop: 2 },
});
