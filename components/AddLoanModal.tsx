import React, { useState } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { useStore } from '../store/useStore';
import { calculateEMI } from '../utils/calculations';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function AddLoanModal({ visible, onClose }: Props) {
  const addLoan = useStore(s => s.addLoan);
  const [name, setName] = useState('');
  const [propertyValue, setPropertyValue] = useState('');
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [termYears, setTermYears] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const previewEMI =
    principal && rate && termYears && !isNaN(Number(principal)) && !isNaN(Number(rate)) && !isNaN(Number(termYears))
      ? calculateEMI(Number(principal), Number(rate), Number(termYears) * 12)
      : null;

  function reset() {
    setName('');
    setPropertyValue('');
    setPrincipal('');
    setRate('');
    setTermYears('');
    setStartDate(new Date().toISOString().split('T')[0]);
  }

  function handleSubmit() {
    if (!name.trim()) { Alert.alert('Name Required', 'Enter a property/loan name.'); return; }
    if (!propertyValue || Number(propertyValue) <= 0) { Alert.alert('Invalid', 'Enter property value.'); return; }
    if (!principal || Number(principal) <= 0) { Alert.alert('Invalid', 'Enter loan principal.'); return; }
    if (!rate || Number(rate) <= 0) { Alert.alert('Invalid', 'Enter interest rate.'); return; }
    if (!termYears || Number(termYears) <= 0) { Alert.alert('Invalid', 'Enter loan term in years.'); return; }

    addLoan(
      name.trim(),
      Number(propertyValue),
      Number(principal),
      Number(rate),
      Math.round(Number(termYears) * 12),
      startDate
    );
    reset();
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <ScrollView>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.title}>Add Property / Loan</Text>

            <Text style={styles.label}>Property / Loan Name</Text>
            <TextInput style={styles.input} placeholder="e.g. Dubai Marina Apartment" placeholderTextColor={COLORS.textMuted} value={name} onChangeText={setName} />

            <Text style={styles.label}>Property Value (AED)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={COLORS.textMuted} value={propertyValue} onChangeText={setPropertyValue} />

            <Text style={styles.label}>Loan Principal (AED)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={COLORS.textMuted} value={principal} onChangeText={setPrincipal} />

            <Text style={styles.label}>Annual Interest Rate (%)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="e.g. 4.5" placeholderTextColor={COLORS.textMuted} value={rate} onChangeText={setRate} />

            <Text style={styles.label}>Loan Term (Years)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="e.g. 20" placeholderTextColor={COLORS.textMuted} value={termYears} onChangeText={setTermYears} />

            <Text style={styles.label}>Start Date</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={COLORS.textMuted} value={startDate} onChangeText={setStartDate} />

            {previewEMI !== null && (
              <View style={styles.emiPreview}>
                <Text style={styles.emiLabel}>Estimated Monthly EMI</Text>
                <Text style={styles.emiValue}>AED {previewEMI.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
              </View>
            )}

            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { reset(); onClose(); }}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
                <Text style={styles.saveText}>Add Loan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48 },
  handle: { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '700', marginBottom: 4 },
  label: { color: COLORS.textSub, fontSize: 13, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, color: COLORS.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  emiPreview: { marginTop: 20, backgroundColor: COLORS.primaryFaint, borderRadius: 12, borderWidth: 1, borderColor: COLORS.primary, padding: 16, alignItems: 'center' },
  emiLabel: { color: COLORS.primary, fontSize: 13, marginBottom: 4 },
  emiValue: { color: COLORS.primary, fontSize: 24, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  cancelText: { color: COLORS.textSub, fontWeight: '600' },
  saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
