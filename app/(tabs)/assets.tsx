import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '../../constants/colors';
import { useStore } from '../../store/useStore';
import { CURRENCIES, Currency } from '../../constants/categories';
import AddAssetModal from '../../components/AddAssetModal';

const DEFAULT_RATES: Record<string, number> = { USD: 1, AED: 3.6725, INR: 83.5, EUR: 0.92 };
const RATES_CACHE_KEY = 'currency_rates_cache';
const RATES_DATE_KEY = 'currency_rates_date';

export default function AssetsScreen() {
  const { assets, deleteAsset, currencyRates, saveCurrencyRates } = useStore();
  const [tab, setTab] = useState<'portfolio' | 'converter'>('portfolio');
  const [showAddModal, setShowAddModal] = useState(false);
  const [rates, setRates] = useState<Record<string, number>>(currencyRates?.rates ?? DEFAULT_RATES);
  const [fromCurrency, setFromCurrency] = useState<Currency>('AED');
  const [toCurrency, setToCurrency] = useState<Currency>('USD');
  const [fromAmount, setFromAmount] = useState('');

  useEffect(() => {
    loadRates();
  }, []);

  async function loadRates() {
    try {
      const cachedDate = await AsyncStorage.getItem(RATES_DATE_KEY);
      const today = new Date().toISOString().split('T')[0];

      if (cachedDate === today) {
        const cached = await AsyncStorage.getItem(RATES_CACHE_KEY);
        if (cached) { setRates(JSON.parse(cached)); return; }
      }

      // Fetch live rates
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      const data = await res.json();
      if (data.rates) {
        const r: Record<string, number> = { USD: 1 };
        for (const c of CURRENCIES) r[c] = data.rates[c] ?? DEFAULT_RATES[c];
        setRates(r);
        saveCurrencyRates('USD', r);
        await AsyncStorage.setItem(RATES_CACHE_KEY, JSON.stringify(r));
        await AsyncStorage.setItem(RATES_DATE_KEY, today);
      }
    } catch {
      setRates(currencyRates?.rates ?? DEFAULT_RATES);
    }
  }

  function convert(amount: number, from: Currency, to: Currency): number {
    const usdAmount = amount / (rates[from] ?? 1);
    return usdAmount * (rates[to] ?? 1);
  }

  const convertedAmount = fromAmount && !isNaN(Number(fromAmount))
    ? convert(Number(fromAmount), fromCurrency, toCurrency)
    : null;

  const stockAssets = assets.filter(a => a.type === 'stock');
  const cryptoAssets = assets.filter(a => a.type === 'crypto');

  function assetValueAED(asset: typeof assets[0]): number {
    const usd = (asset.quantity * asset.avg_buy_price) / (rates[asset.currency] ?? 1);
    return usd * (rates['AED'] ?? 3.6725);
  }

  const totalStockAED = stockAssets.reduce((s, a) => s + assetValueAED(a), 0);
  const totalCryptoAED = cryptoAssets.reduce((s, a) => s + assetValueAED(a), 0);
  const totalPortfolioAED = totalStockAED + totalCryptoAED;

  function confirmDelete(id: number, name: string) {
    Alert.alert('Delete Asset', `Remove ${name} from portfolio?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteAsset(id) },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Assets</Text>
        {tab === 'portfolio' && (
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tabRow}>
        {(['portfolio', 'converter'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'portfolio' ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          {/* Portfolio Summary */}
          <View style={styles.portfolioCard}>
            <Text style={styles.portfolioLabel}>Total Portfolio Value</Text>
            <Text style={styles.portfolioValue}>AED {totalPortfolioAED.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            <View style={styles.portfolioBreak}>
              <View style={styles.portfolioBreakItem}>
                <Ionicons name="bar-chart" size={14} color={COLORS.primary} />
                <Text style={styles.portfolioBreakLabel}>Stocks</Text>
                <Text style={[styles.portfolioBreakValue, { color: COLORS.primary }]}>AED {totalStockAED.toFixed(0)}</Text>
              </View>
              <View style={styles.portfolioBreakItem}>
                <Ionicons name="logo-bitcoin" size={14} color="#F7931A" />
                <Text style={styles.portfolioBreakLabel}>Crypto</Text>
                <Text style={[styles.portfolioBreakValue, { color: '#F7931A' }]}>AED {totalCryptoAED.toFixed(0)}</Text>
              </View>
            </View>
          </View>

          {assets.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="trending-up-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No assets yet</Text>
              <Text style={styles.emptyText}>Add stocks or crypto to track your portfolio.</Text>
            </View>
          ) : (
            assets.map(asset => {
              const valueAED = assetValueAED(asset);
              const totalCost = asset.quantity * asset.avg_buy_price;
              return (
                <View key={asset.id} style={styles.assetCard}>
                  <View style={styles.assetTop}>
                    <View style={[styles.assetIcon, { backgroundColor: asset.type === 'crypto' ? '#F7931A22' : COLORS.primaryFaint }]}>
                      <Ionicons
                        name={asset.type === 'crypto' ? 'logo-bitcoin' : 'bar-chart'}
                        size={18}
                        color={asset.type === 'crypto' ? '#F7931A' : COLORS.primary}
                      />
                    </View>
                    <View style={styles.assetInfo}>
                      <Text style={styles.assetName}>{asset.name}</Text>
                      <Text style={styles.assetMeta}>{asset.quantity} units @ {asset.currency} {asset.avg_buy_price}</Text>
                    </View>
                    <TouchableOpacity onPress={() => confirmDelete(asset.id, asset.name)} style={styles.deleteBtn}>
                      <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.assetBottom}>
                    <View>
                      <Text style={styles.assetLabel}>Cost Basis</Text>
                      <Text style={styles.assetCost}>{asset.currency} {totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.assetLabel}>Value (AED)</Text>
                      <Text style={styles.assetValue}>AED {valueAED.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={styles.converterCard}>
            <Text style={styles.converterTitle}>Currency Converter</Text>
            <Text style={styles.converterSub}>
              Rates updated: {currencyRates?.updated_at?.split(' ')[0] ?? 'Using defaults'}
            </Text>

            <Text style={styles.label}>From</Text>
            <View style={styles.currencyRow}>
              {CURRENCIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.currencyBtn, fromCurrency === c && styles.currencyBtnActive]}
                  onPress={() => setFromCurrency(c)}
                >
                  <Text style={[styles.currencyText, fromCurrency === c && styles.currencyTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              value={fromAmount}
              onChangeText={setFromAmount}
            />

            <View style={styles.swapRow}>
              <View style={styles.dividerLine} />
              <TouchableOpacity
                style={styles.swapBtn}
                onPress={() => { setFromCurrency(toCurrency); setToCurrency(fromCurrency); }}
              >
                <Ionicons name="swap-vertical" size={18} color={COLORS.primary} />
              </TouchableOpacity>
              <View style={styles.dividerLine} />
            </View>

            <Text style={styles.label}>To</Text>
            <View style={styles.currencyRow}>
              {CURRENCIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.currencyBtn, toCurrency === c && styles.currencyBtnActive]}
                  onPress={() => setToCurrency(c)}
                >
                  <Text style={[styles.currencyText, toCurrency === c && styles.currencyTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {convertedAmount !== null && (
              <View style={styles.resultCard}>
                <Text style={styles.resultFrom}>{fromAmount} {fromCurrency}</Text>
                <Ionicons name="arrow-down" size={16} color={COLORS.textMuted} style={{ marginVertical: 4 }} />
                <Text style={styles.resultValue}>{convertedAmount.toFixed(4)} {toCurrency}</Text>
              </View>
            )}

            <Text style={styles.ratesTitle}>Live Rates (base: USD)</Text>
            {CURRENCIES.map(c => (
              <View key={c} style={styles.rateRow}>
                <Text style={styles.rateCurrency}>{c}</Text>
                <Text style={styles.rateValue}>{(rates[c] ?? 0).toFixed(4)}</Text>
              </View>
            ))}

            <TouchableOpacity style={styles.refreshBtn} onPress={loadRates}>
              <Ionicons name="refresh" size={16} color={COLORS.primary} />
              <Text style={styles.refreshText}>Refresh Rates</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      <AddAssetModal visible={showAddModal} onClose={() => setShowAddModal(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, marginBottom: 12 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  addBtn: { width: 40, height: 40, backgroundColor: COLORS.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabRow: { flexDirection: 'row', marginHorizontal: 20, backgroundColor: COLORS.card, borderRadius: 12, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSub, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  portfolioCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  portfolioLabel: { color: COLORS.textSub, fontSize: 13 },
  portfolioValue: { color: COLORS.text, fontSize: 28, fontWeight: '800', marginVertical: 8 },
  portfolioBreak: { flexDirection: 'row', gap: 16, marginTop: 4 },
  portfolioBreakItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  portfolioBreakLabel: { color: COLORS.textSub, fontSize: 12 },
  portfolioBreakValue: { fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', marginTop: 16 },
  emptyText: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center', marginTop: 8 },
  assetCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  assetTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  assetIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  assetInfo: { flex: 1 },
  assetName: { color: COLORS.text, fontWeight: '700', fontSize: 14 },
  assetMeta: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  deleteBtn: { padding: 4 },
  assetBottom: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  assetLabel: { color: COLORS.textMuted, fontSize: 10, marginBottom: 2 },
  assetCost: { color: COLORS.textSub, fontSize: 13, fontWeight: '600' },
  assetValue: { color: COLORS.accent, fontSize: 14, fontWeight: '700' },
  converterCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  converterTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  converterSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 2, marginBottom: 16 },
  label: { color: COLORS.textSub, fontSize: 13, marginBottom: 8, marginTop: 12 },
  currencyRow: { flexDirection: 'row', gap: 10 },
  currencyBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border },
  currencyBtnActive: { backgroundColor: COLORS.primaryFaint, borderColor: COLORS.primary },
  currencyText: { color: COLORS.textSub, fontWeight: '600', fontSize: 13 },
  currencyTextActive: { color: COLORS.primary },
  input: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, color: COLORS.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  swapRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  swapBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.primaryFaint, alignItems: 'center', justifyContent: 'center', marginHorizontal: 12 },
  resultCard: { backgroundColor: COLORS.bg, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16, borderWidth: 1, borderColor: COLORS.accent },
  resultFrom: { color: COLORS.textSub, fontSize: 14 },
  resultValue: { color: COLORS.accent, fontSize: 28, fontWeight: '800' },
  ratesTitle: { color: COLORS.textSub, fontSize: 13, fontWeight: '600', marginTop: 20, marginBottom: 10 },
  rateRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rateCurrency: { color: COLORS.text, fontWeight: '600' },
  rateValue: { color: COLORS.textSub },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: COLORS.primary },
  refreshText: { color: COLORS.primary, fontWeight: '600' },
});
