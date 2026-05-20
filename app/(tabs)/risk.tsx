import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { useStore } from '../../store/useStore';
import {
  calcDTI, calcLiquidityRatio, calcNetWorth, calcConcentrationRisk,
  getMonthlyTotals, getDTIStatus, getLiquidityStatus, formatCurrency,
} from '../../utils/calculations';
import { exportAll } from '../../utils/export';

const DEFAULT_RATES = { USD: 1, AED: 3.6725, INR: 83.5, EUR: 0.92 };

export default function RiskScreen() {
  const { transactions, loans, assets, currencyRates } = useStore();

  const now = new Date();
  const { income: monthlyIncome, expense: monthlyExpense } = getMonthlyTotals(
    transactions, now.getMonth() + 1, now.getFullYear()
  );

  const rates = currencyRates?.rates ?? DEFAULT_RATES;

  const totalMonthlyEMI = loans.reduce((s, l) => s + l.emi_amount, 0);
  const dti = calcDTI(totalMonthlyEMI, monthlyIncome);
  const dtiStatus = getDTIStatus(dti);

  const { cash, propertyEquity, stockValue, cryptoValue, totalAssets, totalLiabilities, netWorth } =
    calcNetWorth(transactions, loans, assets, rates);

  const monthlyLiabilities = totalMonthlyEMI + monthlyExpense - monthlyIncome > 0
    ? monthlyExpense
    : totalMonthlyEMI;
  const liquidity = calcLiquidityRatio(Math.max(0, monthlyIncome - monthlyExpense - totalMonthlyEMI), monthlyLiabilities);
  const liqStatus = getLiquidityStatus(liquidity);

  const concentration = calcConcentrationRisk(cash, propertyEquity, stockValue, cryptoValue, totalAssets);

  const highestConcentration = Object.entries(concentration).sort((a, b) => b[1] - a[1])[0];

  async function handleExport() {
    await exportAll(transactions, loans, assets);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Risk Report</Text>
        <TouchableOpacity style={styles.exportBtn} onPress={handleExport}>
          <Ionicons name="download-outline" size={18} color={COLORS.primary} />
          <Text style={styles.exportText}>Export</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Net Worth Card */}
        <View style={styles.netWorthCard}>
          <Text style={styles.netWorthLabel}>Net Worth</Text>
          <Text style={[styles.netWorthValue, { color: netWorth >= 0 ? COLORS.accent : COLORS.danger }]}>
            {formatCurrency(Math.abs(netWorth))}
          </Text>
          <View style={styles.nwRow}>
            <View style={styles.nwItem}>
              <Text style={styles.nwLabel}>Total Assets</Text>
              <Text style={[styles.nwValue, { color: COLORS.accent }]}>{formatCurrency(totalAssets)}</Text>
            </View>
            <View style={styles.nwDivider} />
            <View style={styles.nwItem}>
              <Text style={styles.nwLabel}>Total Liabilities</Text>
              <Text style={[styles.nwValue, { color: COLORS.danger }]}>{formatCurrency(totalLiabilities)}</Text>
            </View>
          </View>
        </View>

        {/* DTI */}
        <View style={styles.metricCard}>
          <View style={styles.metricTop}>
            <View>
              <Text style={styles.metricTitle}>Debt-to-Income Ratio</Text>
              <Text style={styles.metricSub}>Monthly EMI / Monthly Income</Text>
            </View>
            <View style={[styles.metricBadge, { backgroundColor: dtiStatus.color + '22', borderColor: dtiStatus.color }]}>
              <Text style={[styles.metricBadgeText, { color: dtiStatus.color }]}>{dtiStatus.label}</Text>
            </View>
          </View>
          <Text style={[styles.metricBigValue, { color: dtiStatus.color }]}>{dti.toFixed(1)}%</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.min(100, dti)}%` as any, backgroundColor: dtiStatus.color }]} />
          </View>
          <View style={styles.metricLegend}>
            <Text style={styles.legendItem}><Text style={{ color: COLORS.accent }}>0–30%</Text> Healthy</Text>
            <Text style={styles.legendItem}><Text style={{ color: COLORS.warning }}>30–43%</Text> Moderate</Text>
            <Text style={styles.legendItem}><Text style={{ color: COLORS.danger }}>43%+</Text> High Risk</Text>
          </View>
          <View style={styles.metricBreakdown}>
            <Text style={styles.breakdownText}>EMI: {formatCurrency(totalMonthlyEMI)}/mo</Text>
            <Text style={styles.breakdownText}>Income: {formatCurrency(monthlyIncome)}/mo</Text>
          </View>
        </View>

        {/* Liquidity */}
        <View style={styles.metricCard}>
          <View style={styles.metricTop}>
            <View>
              <Text style={styles.metricTitle}>Liquidity Ratio</Text>
              <Text style={styles.metricSub}>Available Cash / Monthly Liabilities</Text>
            </View>
            <View style={[styles.metricBadge, { backgroundColor: liqStatus.color + '22', borderColor: liqStatus.color }]}>
              <Text style={[styles.metricBadgeText, { color: liqStatus.color }]}>{liqStatus.label}</Text>
            </View>
          </View>
          <Text style={[styles.metricBigValue, { color: liqStatus.color }]}>
            {liquidity > 100 ? '99+' : liquidity.toFixed(2)}x
          </Text>
          <View style={styles.metricBreakdown}>
            <Text style={styles.breakdownText}>Available Cash: {formatCurrency(Math.max(0, monthlyIncome - monthlyExpense - totalMonthlyEMI))}</Text>
            <Text style={styles.breakdownText}>Liabilities: {formatCurrency(monthlyLiabilities)}/mo</Text>
          </View>
          <View style={styles.metricLegend}>
            <Text style={styles.legendItem}><Text style={{ color: COLORS.accent }}>2x+</Text> Strong</Text>
            <Text style={styles.legendItem}><Text style={{ color: COLORS.warning }}>1–2x</Text> Adequate</Text>
            <Text style={styles.legendItem}><Text style={{ color: COLORS.danger }}>&lt;1x</Text> Low</Text>
          </View>
        </View>

        {/* Concentration Risk */}
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Asset Concentration</Text>
          <Text style={styles.metricSub}>Distribution of your total assets</Text>

          {totalAssets === 0 ? (
            <Text style={[styles.metricSub, { marginTop: 16 }]}>Add transactions and assets to see breakdown</Text>
          ) : (
            <>
              {Object.entries(concentration).map(([label, pct]) => (
                <View key={label} style={styles.concRow}>
                  <Text style={styles.concLabel}>{label}</Text>
                  <View style={styles.concBarTrack}>
                    <View style={[styles.concBarFill, {
                      width: `${pct}%` as any,
                      backgroundColor: pct > 70 ? COLORS.danger : pct > 50 ? COLORS.warning : COLORS.primary,
                    }]} />
                  </View>
                  <Text style={styles.concPct}>{pct.toFixed(1)}%</Text>
                </View>
              ))}

              {highestConcentration && highestConcentration[1] > 70 && (
                <View style={styles.alertBox}>
                  <Ionicons name="warning" size={16} color={COLORS.warning} />
                  <Text style={styles.alertText}>
                    High concentration: {highestConcentration[0]} represents {highestConcentration[1].toFixed(1)}% of your assets. Consider diversifying.
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Asset Breakdown */}
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Asset Breakdown (AED)</Text>
          {[
            { label: 'Cash / Savings', value: cash, color: COLORS.accent },
            { label: 'Real Estate Equity', value: propertyEquity, color: COLORS.warning },
            { label: 'Stock Portfolio', value: stockValue * (rates['AED'] ?? 3.6725), color: COLORS.primary },
            { label: 'Crypto Portfolio', value: cryptoValue * (rates['AED'] ?? 3.6725), color: '#F7931A' },
          ].map(item => (
            <View key={item.label} style={styles.assetBreakRow}>
              <View style={[styles.assetDot, { backgroundColor: item.color }]} />
              <Text style={styles.assetBreakLabel}>{item.label}</Text>
              <Text style={[styles.assetBreakValue, { color: item.color }]}>{formatCurrency(item.value)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, marginBottom: 16 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  exportBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  exportText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },
  netWorthCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  netWorthLabel: { color: COLORS.textSub, fontSize: 13 },
  netWorthValue: { fontSize: 32, fontWeight: '800', marginVertical: 4, marginBottom: 16 },
  nwRow: { flexDirection: 'row', alignItems: 'center' },
  nwItem: { flex: 1, alignItems: 'center' },
  nwLabel: { color: COLORS.textMuted, fontSize: 11 },
  nwValue: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  nwDivider: { width: 1, height: 36, backgroundColor: COLORS.border },
  metricCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: COLORS.border },
  metricTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  metricTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  metricSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  metricBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  metricBadgeText: { fontSize: 12, fontWeight: '700' },
  metricBigValue: { fontSize: 36, fontWeight: '800', marginBottom: 12 },
  progressTrack: { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', borderRadius: 4 },
  metricLegend: { flexDirection: 'row', gap: 16, marginBottom: 10 },
  legendItem: { color: COLORS.textMuted, fontSize: 11 },
  metricBreakdown: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  breakdownText: { color: COLORS.textSub, fontSize: 12 },
  concRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  concLabel: { color: COLORS.textSub, fontSize: 13, width: 110 },
  concBarTrack: { flex: 1, height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden', marginHorizontal: 10 },
  concBarFill: { height: '100%', borderRadius: 4 },
  concPct: { color: COLORS.text, fontSize: 12, fontWeight: '600', width: 42, textAlign: 'right' },
  alertBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: COLORS.warningFaint, borderRadius: 10, padding: 12, marginTop: 14, borderWidth: 1, borderColor: COLORS.warning },
  alertText: { color: COLORS.warning, fontSize: 12, flex: 1, lineHeight: 18 },
  assetBreakRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  assetDot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
  assetBreakLabel: { color: COLORS.textSub, fontSize: 13, flex: 1 },
  assetBreakValue: { fontSize: 13, fontWeight: '700' },
});
