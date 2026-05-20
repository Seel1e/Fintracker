import React, { useState } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { useStore } from '../store/useStore';

interface Props {
  visible: boolean;
  onClose: () => void;
  month: number;
  year: number;
}

export default function AddBudgetModal({ visible, onClose, month, year }: Props) {
  const upsertBudget = useStore(s => s.upsertBudget);
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');

  function reset() {
    setCategory('');
    setLimit('');
  }

  function handleSubmit() {
    if (!category) {
      Alert.alert('Select Category', 'Please select a category.');
      return;
    }
    if (!limit || isNaN(Number(limit)) || Number(limit) <= 0) {
      Alert.alert('Invalid Limit', 'Please enter a valid monthly limit.');
      return;
    }
    upsertBudget(category, Number(limit), month, year);
    reset();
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
          <Text style={styles.title}>Set Budget</Text>

          <Text style={styles.label}>Category</Text>
          <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
            {EXPENSE_CATEGORIES.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.row, category === c && styles.rowSelected]}
                onPress={() => setCategory(c)}
              >
                <Text style={[styles.rowText, category === c && styles.rowTextSelected]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Monthly Limit (AED)</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={COLORS.textMuted}
            value={limit}
            onChangeText={setLimit}
          />

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
              <Text style={styles.saveText}>Save Budget</Text>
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
  title: { color: COLORS.text, fontSize: 20, fontWeight: '700', marginBottom: 16 },
  label: { color: COLORS.textSub, fontSize: 13, marginBottom: 8, marginTop: 12 },
  row: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, marginBottom: 4 },
  rowSelected: { backgroundColor: COLORS.primaryFaint, borderWidth: 1, borderColor: COLORS.primary },
  rowText: { color: COLORS.textSub },
  rowTextSelected: { color: COLORS.primary, fontWeight: '600' },
  input: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, color: COLORS.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  cancelText: { color: COLORS.textSub, fontWeight: '600' },
  saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
