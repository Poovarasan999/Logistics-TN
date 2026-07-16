import React, { useState } from 'react';
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import CustomChart from '../../components/common/CustomChart';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

export default function AnalyticsScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const [activeReport, setActiveReport] = useState<'revenue' | 'volume' | 'satisfaction'>('revenue');

  // Analytical series data
  const revenueData = [
    { label: 'Jan', value: 12000 },
    { label: 'Feb', value: 15400 },
    { label: 'Mar', value: 19800 },
    { label: 'Apr', value: 16500 },
    { label: 'May', value: 24000 },
  ];

  const volumeData = [
    { label: 'Jan', value: 820 },
    { label: 'Feb', value: 1050 },
    { label: 'Mar', value: 1300 },
    { label: 'Apr', value: 1100 },
    { label: 'May', value: 1600 },
  ];

  const satisfactionData = [
    { label: '5 Star', value: 180 },
    { label: '4 Star', value: 65 },
    { label: '3 Star', value: 12 },
    { label: '2 Star', value: 4 },
    { label: '1 Star', value: 2 },
  ];

  const getChartData = () => {
    switch (activeReport) {
      case 'revenue':
        return revenueData;
      case 'volume':
        return volumeData;
      case 'satisfaction':
        return satisfactionData;
      default:
        return revenueData;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="System Analytics" />

      {/* Report selector tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.surfaceVariant }]}>
        <TouchableOpacity
          style={[styles.tab, activeReport === 'revenue' && { backgroundColor: colors.surface }]}
          onPress={() => setActiveReport('revenue')}
        >
          <Text style={[styles.tabText, { color: activeReport === 'revenue' ? colors.primary : colors.textSecondary }]}>
            Revenue
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeReport === 'volume' && { backgroundColor: colors.surface }]}
          onPress={() => setActiveReport('volume')}
        >
          <Text style={[styles.tabText, { color: activeReport === 'volume' ? colors.primary : colors.textSecondary }]}>
            Volume
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeReport === 'satisfaction' && { backgroundColor: colors.surface }]}
          onPress={() => setActiveReport('satisfaction')}
        >
          <Text style={[styles.tabText, { color: activeReport === 'satisfaction' ? colors.primary : colors.textSecondary }]}>
            Ratings
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* SVG chart dynamic wrapper */}
        <CustomChart
          type={activeReport === 'satisfaction' ? 'donut' : 'line'}
          data={getChartData()}
          title={`AGGREGATED SYSTEM ${activeReport.toUpperCase()}`}
          color={activeReport === 'volume' ? colors.secondary : colors.primary}
        />

        {/* Detailed KPI Card */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Core Performance Indicators (KPIs)</Text>
          <View style={styles.kpiRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Average order value:</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 13 }}>₹15.20</Text>
          </View>
          <View style={styles.kpiRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Successful delivery rate:</Text>
            <Text style={{ color: colors.success, fontWeight: 'bold', fontSize: 13 }}>98.4%</Text>
          </View>
          <View style={styles.kpiRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Average driver rating:</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 13 }}>★ 4.8 / 5.0</Text>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollContainer: {
    padding: 16,
  },
  card: {
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
});
