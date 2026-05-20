import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { COLORS } from '../constants/colors';
import { Ionicons } from '@expo/vector-icons';

export default function AuthScreen() {
  const [checking, setChecking] = useState(true);
  const [authAvailable, setAuthAvailable] = useState(false);
  const [authType, setAuthType] = useState<'faceId' | 'fingerprint' | 'none'>('none');

  useEffect(() => {
    checkBiometrics();
  }, []);

  async function checkBiometrics() {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        router.replace('/(tabs)');
        return;
      }

      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setAuthType('faceId');
      } else {
        setAuthType('fingerprint');
      }

      setAuthAvailable(true);
      setChecking(false);
      authenticate();
    } catch {
      router.replace('/(tabs)');
    }
  }

  async function authenticate() {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access your finances',
        fallbackLabel: 'Use Passcode',
        disableDeviceFallback: false,
      });

      if (result.success) {
        router.replace('/(tabs)');
      }
    } catch {
      // Stay on auth screen so user can retry
    }
  }

  if (checking) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Ionicons name="shield-checkmark" size={64} color={COLORS.primary} />
      </View>

      <Text style={styles.appName}>FinanceApp</Text>
      <Text style={styles.tagline}>Your private financial dashboard</Text>

      <TouchableOpacity style={styles.unlockBtn} onPress={authenticate}>
        <Ionicons
          name={authType === 'faceId' ? 'scan-outline' : 'finger-print-outline'}
          size={28}
          color="#fff"
        />
        <Text style={styles.unlockText}>
          {authType === 'faceId' ? 'Unlock with Face ID' : 'Unlock with Touch ID'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.privacyNote}>All data is stored locally on your device.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 32 },
  iconWrap: {
    width: 120, height: 120, borderRadius: 30,
    backgroundColor: COLORS.primaryFaint, alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  appName: { color: COLORS.text, fontSize: 32, fontWeight: '800', marginBottom: 8 },
  tagline: { color: COLORS.textSub, fontSize: 15, marginBottom: 56 },
  unlockBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.primary, paddingVertical: 16, paddingHorizontal: 32,
    borderRadius: 16, marginBottom: 32,
  },
  unlockText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  privacyNote: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center' },
});
