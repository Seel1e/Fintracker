import React, { useMemo } from 'react';
import {
  Modal, View, Text, TouchableOpacity, FlatList, StyleSheet,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { Loan, LoanPayment } from '../types';
import { generateAmortizationSchedule } from '../utils/calculations';

interface Props {
  visible: boolean;
  onClose: () => void;
  loan: Loan;
  payments: LoanPayment[];
}

export default function AmortizationModal({ visible, onClose, loan, payments }: Props) {
  const schedule = useMemo(
    () => generateAmortizationSchedule(loan, payments),
    [loan, payments]
  );

  const totalInterest = schedule.reduce((s, e) => s + e.interest, 0);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{loan.name}</Text>
              <Text style={styles.subtitle}>Amortization Schedule</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>Done</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Principal</Text>
              <Text style={styles.summaryValue}>AED {loan.principal.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Interest</Text>
              <Text style={[styles.summaryValue, { color: COLORS.warning }]}>AED {totalInterest.toLocaleString('en-US', { maximumFractionDigits: 0 })}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Monthly EMI</Text>
              <Text style={[styles.summaryValue, { color: COLORS.primary }]}>AED {loan.emi_amount.toFixed(0)}</Text>
            </View>
          </View>

          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, { flex: 0.5 }]}>#</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Date</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'right' }]}>Principal</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'right' }]}>Interest</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.2, textAlign: 'right' }]}>Balance</Text>
          </View>

          <FlatList
            data={schedule}
            keyExtractor={item => String(item.month)}
            renderItem={({ item }) => (
              <View style={[styles.tableRow, item.isPaid && styles.tableRowPaid]}>
                <Text style={[styles.tableCell, { flex: 0.5, color: item.isPaid ? COLORS.accent : COLORS.textMuted }]}>{item.month}</Text>
                <Text style={[styles.tableCell, { flex: 1.2 }]}>{item.date.slice(0, 7)}</Text>
                <Text style={[styles.tableCell, { flex: 1, textAlign: 'right', color: COLORS.accent }]}>{item.principal.toFixed(0)}</Text>
                <Text style={[styles.tableCell, { flex: 1, textAlign: 'right', color: COLORS.warning }]}>{item.interest.toFixed(0)}</Text>
                <Text style={[styles.tableCell, { flex: 1.2, textAlign: 'right' }]}>{item.balance.toFixed(0)}</Text>
              </View>
            )}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: { flex: 1, backgroundColor: COLORS.bg, marginTop: 60, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  subtitle: { color: COLORS.textSub, fontSize: 13, marginTop: 2 },
  closeBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  closeText: { color: '#fff', fontWeight: '600' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 16 },
  summaryItem: { alignItems: 'center' },
  summaryLabel: { color: COLORS.textMuted, fontSize: 11 },
  summaryValue: { color: COLORS.text, fontSize: 14, fontWeight: '700', marginTop: 2 },
  tableHeader: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: COLORS.border, marginBottom: 4 },
  tableHeaderCell: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600', flex: 1 },
  tableRow: { flexDirection: 'row', paddingVertical: 9, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: COLORS.border + '44' },
  tableRowPaid: { opacity: 0.5 },
  tableCell: { color: COLORS.text, fontSize: 12, flex: 1 },
});
