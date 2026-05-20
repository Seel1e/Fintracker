import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { initializeDatabase } from '../database/db';
import { useStore } from '../store/useStore';
import { setupNotifications } from '../utils/notifications';
import { COLORS } from '../constants/colors';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const loadAll = useStore(s => s.loadAll);

  useEffect(() => {
    try {
      initializeDatabase();
      loadAll();
    } catch (e) {
      console.error('DB init error:', e);
    }
    setupNotifications().catch(() => {});
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.bg } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}
