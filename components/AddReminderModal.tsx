import React, { useState } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity, Switch,
  StyleSheet, KeyboardAvoidingView, Platform, Alert, ScrollView,
} from 'react-native';
import { COLORS } from '../constants/colors';
import { useStore } from '../store/useStore';
import { scheduleReminder } from '../utils/notifications';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const TYPES = [
  { value: 'bill', label: 'Bill' },
  { value: 'custom', label: 'Custom' },
] as const;

const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;

export default function AddReminderModal({ visible, onClose }: Props) {
  const addReminder = useStore(s => s.addReminder);
  const updateReminderNotifId = useStore(s => s.updateReminderNotifId);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'bill' | 'custom'>('bill');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueTime, setDueTime] = useState('09:00');
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState<string>('monthly');

  function reset() {
    setTitle('');
    setType('bill');
    setDueDate(new Date().toISOString().split('T')[0]);
    setDueTime('09:00');
    setRecurring(false);
    setFrequency('monthly');
  }

  async function handleSubmit() {
    if (!title.trim()) { Alert.alert('Title Required', 'Enter a reminder title.'); return; }
    if (!dueDate.match(/^\d{4}-\d{2}-\d{2}$/)) { Alert.alert('Invalid Date', 'Use format YYYY-MM-DD'); return; }

    const [h, m] = dueTime.split(':').map(Number);
    const dateObj = new Date(`${dueDate}T${dueTime}:00`);

    let notifId: string | null = null;
    try {
      notifId = await scheduleReminder(
        title.trim(),
        recurring ? `Recurring ${type} reminder` : `Due: ${dueDate}`,
        dateObj,
        recurring,
        recurring ? frequency : undefined
      );
    } catch (e) {
      // Notifications permission not granted; save reminder without notification
    }

    const id = addReminder(
      title.trim(),
      type,
      dueDate,
      recurring ? 1 : 0,
      recurring ? frequency : null,
      notifId,
      null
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
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Add Reminder</Text>

          <View style={styles.typeRow}>
            {TYPES.map(t => (
              <TouchableOpacity
                key={t.value}
                style={[styles.typeBtn, type === t.value && styles.typeBtnActive]}
                onPress={() => setType(t.value)}
              >
                <Text style={[styles.typeBtnText, type === t.value && styles.typeBtnTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Title</Text>
          <TextInput style={styles.input} placeholder="e.g. Pay Electricity Bill" placeholderTextColor={COLORS.textMuted} value={title} onChangeText={setTitle} />

          <Text style={styles.label}>Due Date</Text>
          <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={COLORS.textMuted} value={dueDate} onChangeText={setDueDate} />

          <Text style={styles.label}>Time (HH:MM)</Text>
          <TextInput style={styles.input} placeholder="09:00" placeholderTextColor={COLORS.textMuted} value={dueTime} onChangeText={setDueTime} />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Recurring</Text>
            <Switch
              value={recurring}
              onValueChange={setRecurring}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={recurring ? '#fff' : COLORS.textMuted}
            />
          </View>

          {recurring && (
            <>
              <Text style={styles.label}>Frequency</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {FREQUENCIES.map(f => (
                  <TouchableOpacity
                    key={f}
                    style={[styles.chip, frequency === f && styles.chipActive]}
                    onPress={() => setFrequency(f)}
                  >
                    <Text style={[styles.chipText, frequency === f && styles.chipTextActive]}>
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { reset(); onClose(); }}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
              <Text style={styles.saveText}>Save</Text>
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
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  switchLabel: { color: COLORS.text, fontSize: 15, fontWeight: '500' },
  chip: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8 },
  chipActive: { backgroundColor: COLORS.primaryFaint, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSub, fontSize: 13 },
  chipTextActive: { color: COLORS.primary, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  cancelText: { color: COLORS.textSub, fontWeight: '600' },
  saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
