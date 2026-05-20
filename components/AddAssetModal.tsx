import React, { useState } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { CURRENCIES } from '../constants/categories';
import { useStore } from '../store/useStore';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function AddAssetModal({ visible, onClose }: Props) {
  const addAsset = useStore(s => s.addAsset);
  const [name, setName] = useState('');
  const [type, setType] = useState<'stock' | 'crypto'>('stock');
  const [quantity, setQuantity] = useState('');
  const [avgBuyPrice, setAvgBuyPrice] = useState('');
  const [currency, setCurrency] = useState('USD');

  const totalValue =
    quantity && avgBuyPrice && !isNaN(Number(quantity)) && !isNaN(Number(avgBuyPrice))
      ? Number(quantity) * Number(avgBuyPrice)
      : null;

  function reset() {
    setName('');
    setType('stock');
    setQuantity('');
    setAvgBuyPrice('');
    setCurrency('USD');
  }

  function handleSubmit() {
    if (!name.trim()) { Alert.alert('Name Required', 'Enter an asset name.'); return; }
    if (!quantity || Number(quantity) <= 0) { Alert.alert('Invalid', 'Enter a valid quantity.'); return; }
    if (!avgBuyPrice || Number(avgBuyPrice) <= 0) { Alert.alert('Invalid', 'Enter a valid buy price.'); return; }

    addAsset(name.trim(), type, Number(quantity), Number(avgBuyPrice), currency);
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
          <Text style={styles.title}>Add Asset</Text>

          <View style={styles.typeRow}>
            {(['stock', 'crypto'] as const).map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.typeBtn, type === t && styles.typeBtnActive]}
                onPress={() => setType(t)}
              >
                <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextActive]}>
                  {t === 'stock' ? 'Stock' : 'Crypto'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Asset Name / Ticker</Text>
          <TextInput style={styles.input} placeholder="e.g. AAPL, BTC" placeholderTextColor={COLORS.textMuted} value={name} onChangeText={setName} autoCapitalize="characters" />

          <Text style={styles.label}>Quantity</Text>
          <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={COLORS.textMuted} value={quantity} onChangeText={setQuantity} />

          <Text style={styles.label}>Average Buy Price</Text>
          <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={COLORS.textMuted} value={avgBuyPrice} onChangeText={setAvgBuyPrice} />

          <Text style={styles.label}>Currency</Text>
          <View style={styles.currencyRow}>
            {CURRENCIES.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.currencyBtn, currency === c && styles.currencyBtnActive]}
                onPress={() => setCurrency(c)}
              >
                <Text style={[styles.currencyText, currency === c && styles.currencyTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {totalValue !== null && (
            <View style={styles.previewCard}>
              <Text style={styles.previewLabel}>Total Position Value</Text>
              <Text style={styles.previewValue}>{currency} {totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
              <Text style={styles.saveText}>Add Asset</Text>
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
  typeRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  typeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  typeBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeBtnText: { color: COLORS.textSub, fontWeight: '600' },
  typeBtnTextActive: { color: '#fff' },
  label: { color: COLORS.textSub, fontSize: 13, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, color: COLORS.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  currencyRow: { flexDirection: 'row', gap: 10 },
  currencyBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border },
  currencyBtnActive: { backgroundColor: COLORS.primaryFaint, borderColor: COLORS.primary },
  currencyText: { color: COLORS.textSub, fontWeight: '600' },
  currencyTextActive: { color: COLORS.primary },
  previewCard: { marginTop: 16, backgroundColor: COLORS.accentFaint, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.accent },
  previewLabel: { color: COLORS.accent, fontSize: 12 },
  previewValue: { color: COLORS.accent, fontSize: 20, fontWeight: '700', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  cancelText: { color: COLORS.textSub, fontWeight: '600' },
  saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
