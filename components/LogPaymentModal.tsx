import React, { useState } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { useStore } from '../store/useStore';
import { Loan } from '../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  loan: Loan;
}

export default function LogPaymentModal({ visible, onClose, loan }: Props) {
  const addLoanPayment = useStore(s => s.addLoanPayment);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const r = loan.interest_rate / 12 / 100;
  const interestDue = Math.round(loan.outstanding_principal * r * 100) / 100;
  const principalDue = Math.round((loan.emi_amount - interestDue) * 100) / 100;
  const newBalance = Math.max(0, Math.round((loan.outstanding_principal - principalDue) * 100) / 100);

  function handleSubmit() {
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Invalid Date', 'Use format YYYY-MM-DD');
      return;
    }
    if (loan.outstanding_principal <= 0) {
      Alert.alert('Loan Paid Off', 'This loan has already been fully paid.');
      return;
    }
    addLoanPayment(loan.id, date, loan.emi_amount, principalDue, interestDue, newBalance);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Log EMI Payment</Text>
          <Text style={styles.loanName}>{loan.name}</Text>

          <View style={styles.breakdownRow}>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>EMI Amount</Text>
              <Text style={styles.breakdownValue}>AED {loan.emi_amount.toFixed(2)}</Text>
            </View>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Principal</Text>
              <Text style={[styles.breakdownValue, { color: COLORS.accent }]}>AED {principalDue.toFixed(2)}</Text>
            </View>
            <View style={styles.breakdownItem}>
              <Text style={styles.breakdownLabel}>Interest</Text>
              <Text style={[styles.breakdownValue, { color: COLORS.warning }]}>AED {interestDue.toFixed(2)}</Text>
            </View>
          </View>

          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>New Outstanding Balance</Text>
            <Text style={styles.balanceValue}>AED {newBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
          </View>

          <Text style={styles.label}>Payment Date</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={COLORS.textMuted}
            value={date}
            onChangeText={setDate}
          />

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
              <Text style={styles.saveText}>Log Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  handle: { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '700' },
  loanName: { color: COLORS.textSub, fontSize: 14, marginBottom: 20, marginTop: 4 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  breakdownItem: { alignItems: 'center', flex: 1 },
  breakdownLabel: { color: COLORS.textMuted, fontSize: 11, marginBottom: 4 },
  breakdownValue: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  balanceCard: { backgroundColor: COLORS.bg, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  balanceLabel: { color: COLORS.textSub, fontSize: 13, marginBottom: 4 },
  balanceValue: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  label: { color: COLORS.textSub, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, color: COLORS.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  cancelText: { color: COLORS.textSub, fontWeight: '600' },
  saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.accent, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
