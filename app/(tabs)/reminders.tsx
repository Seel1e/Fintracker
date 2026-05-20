import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { useStore } from '../../store/useStore';
import AddReminderModal from '../../components/AddReminderModal';
import { cancelNotification } from '../../utils/notifications';
import { Reminder } from '../../types';

const TYPE_CONFIG = {
  bill: { icon: 'receipt-outline' as const, color: COLORS.warning, label: 'Bill' },
  emi: { icon: 'home-outline' as const, color: COLORS.danger, label: 'EMI' },
  custom: { icon: 'star-outline' as const, color: COLORS.primary, label: 'Custom' },
};

export default function RemindersScreen() {
  const { reminders, deleteReminder, loans } = useStore();
  const [showModal, setShowModal] = useState(false);

  const now = new Date();

  const upcoming = reminders.filter(r => new Date(r.due_date) >= now);
  const past = reminders.filter(r => new Date(r.due_date) < now && !r.recurring);

  async function confirmDelete(reminder: Reminder) {
    Alert.alert('Delete Reminder', `Remove "${reminder.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (reminder.notification_id) {
            await cancelNotification(reminder.notification_id).catch(() => {});
          }
          deleteReminder(reminder.id);
        },
      },
    ]);
  }

  const daysUntil = (dateStr: string): number => {
    const d = new Date(dateStr);
    const diff = d.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  function ReminderCard({ reminder }: { reminder: Reminder }) {
    const cfg = TYPE_CONFIG[reminder.type as keyof typeof TYPE_CONFIG] ?? TYPE_CONFIG.custom;
    const days = daysUntil(reminder.due_date);
    const urgency = days <= 1 ? COLORS.danger : days <= 3 ? COLORS.warning : COLORS.textSub;

    return (
      <View style={styles.reminderCard}>
        <View style={[styles.reminderIcon, { backgroundColor: cfg.color + '22' }]}>
          <Ionicons name={cfg.icon} size={18} color={cfg.color} />
        </View>
        <View style={styles.reminderInfo}>
          <Text style={styles.reminderTitle}>{reminder.title}</Text>
          <View style={styles.reminderMeta}>
            <View style={[styles.typeBadge, { backgroundColor: cfg.color + '22' }]}>
              <Text style={[styles.typeBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
            </View>
            {reminder.recurring ? (
              <View style={styles.recurringBadge}>
                <Ionicons name="repeat" size={10} color={COLORS.primary} />
                <Text style={styles.recurringText}>{reminder.frequency}</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.reminderDate, { color: urgency }]}>
            {reminder.due_date}
            {days >= 0 ? ` · ${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`}` : ' · Overdue'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => confirmDelete(reminder)} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Reminders</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* EMI Reminders from Loans */}
        {loans.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Loan EMIs</Text>
            {loans.map(loan => (
              <View key={loan.id} style={[styles.reminderCard, { borderColor: COLORS.danger + '50' }]}>
                <View style={[styles.reminderIcon, { backgroundColor: COLORS.dangerFaint }]}>
                  <Ionicons name="home-outline" size={18} color={COLORS.danger} />
                </View>
                <View style={styles.reminderInfo}>
                  <Text style={styles.reminderTitle}>{loan.name}</Text>
                  <Text style={styles.reminderMeta2}>EMI: AED {loan.emi_amount.toFixed(2)}/month</Text>
                  <Text style={styles.reminderDate}>Auto-scheduled 3 days before due</Text>
                </View>
                <View style={[styles.autoTag]}>
                  <Text style={styles.autoTagText}>Auto</Text>
                </View>
              </View>
            ))}
          </>
        )}

        {/* Upcoming Reminders */}
        <Text style={styles.sectionLabel}>Upcoming ({upcoming.length})</Text>
        {upcoming.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={40} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No upcoming reminders</Text>
            <Text style={styles.emptySubText}>Tap + to add bills, EMIs, or custom alerts</Text>
          </View>
        ) : (
          upcoming.map(r => <ReminderCard key={r.id} reminder={r} />)
        )}

        {/* Past Reminders */}
        {past.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 24 }]}>Past</Text>
            {past.map(r => (
              <View key={r.id} style={{ opacity: 0.5 }}>
                <ReminderCard reminder={r} />
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <AddReminderModal visible={showModal} onClose={() => setShowModal(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, marginBottom: 16 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  addBtn: { width: 40, height: 40, backgroundColor: COLORS.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { color: COLORS.textSub, fontSize: 13, fontWeight: '600', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: COLORS.textMuted, fontSize: 15, marginTop: 12 },
  emptySubText: { color: COLORS.textMuted, fontSize: 12, marginTop: 4 },
  reminderCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  reminderIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  reminderInfo: { flex: 1 },
  reminderTitle: { color: COLORS.text, fontWeight: '600', fontSize: 14 },
  reminderMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  reminderMeta2: { color: COLORS.textSub, fontSize: 12, marginTop: 2 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  typeBadgeText: { fontSize: 10, fontWeight: '700' },
  recurringBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.primaryFaint, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  recurringText: { color: COLORS.primary, fontSize: 10, fontWeight: '600' },
  reminderDate: { color: COLORS.textMuted, fontSize: 11, marginTop: 4 },
  deleteBtn: { padding: 4 },
  autoTag: { backgroundColor: COLORS.accentFaint, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  autoTagText: { color: COLORS.accent, fontSize: 11, fontWeight: '700' },
});
