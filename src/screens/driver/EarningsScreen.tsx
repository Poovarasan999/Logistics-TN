import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import CustomChart from '../../components/common/CustomChart';
import { useOrderStore } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function EarningsScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { driverStats, setDriverStats } = useOrderStore();
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchEarnings = async () => {
    try {
      const response = await apiClient.get('/orders/driver/stats');
      if (response.data && response.data.success) {
        setDriverStats(response.data.data);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    fetchEarnings();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchEarnings();
  };

  // Mock historical series for chart visualization
  const dailyData = [
    { label: 'Mon', value: 45 },
    { label: 'Tue', value: 65 },
    { label: 'Wed', value: 120 },
    { label: 'Thu', value: 90 },
    { label: 'Fri', value: 160 },
  ];

  const weeklyData = [
    { label: 'Wk 1', value: 380 },
    { label: 'Wk 2', value: 490 },
    { label: 'Wk 3', value: 320 },
    { label: 'Wk 4', value: 600 },
  ];

  const monthlyData = [
    { label: 'Feb', value: 1850 },
    { label: 'Mar', value: 2100 },
    { label: 'Apr', value: 1720 },
    { label: 'May', value: 2400 },
    { label: 'Jun', value: driverStats?.earnings.total || 0 },
  ];

  const getChartData = () => {
    switch (activeTab) {
      case 'daily':
        return dailyData;
      case 'weekly':
        return weeklyData;
      case 'monthly':
        return monthlyData;
      default:
        return dailyData;
    }
  };

  const getChartType = () => {
    return activeTab === 'monthly' ? 'line' : 'bar';
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="My Earnings" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="My Earnings" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {/* Overall Earnings Card */}
        <Card style={styles.summaryCard}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>TOTAL NET EARNINGS</Text>
          <Text style={[styles.summaryValue, { color: colors.success }]}>
            ₹{driverStats?.earnings.total.toFixed(2) || '0.00'}
          </Text>
          <Text style={[styles.summaryHint, { color: colors.textSecondary }]}>
            Weekly Payout Target: ₹500.00
          </Text>
        </Card>

        {/* Tab Controls */}
        <View style={[styles.tabBar, { backgroundColor: colors.surfaceVariant }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'daily' && { backgroundColor: colors.surface }]}
            onPress={() => setActiveTab('daily')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'daily' ? colors.primary : colors.textSecondary }]}>
              Daily
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'weekly' && { backgroundColor: colors.surface }]}
            onPress={() => setActiveTab('weekly')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'weekly' ? colors.primary : colors.textSecondary }]}>
              Weekly
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'monthly' && { backgroundColor: colors.surface }]}
            onPress={() => setActiveTab('monthly')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'monthly' ? colors.primary : colors.textSecondary }]}>
              Monthly
            </Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic Chart block */}
        <CustomChart
          type={getChartType()}
          data={getChartData()}
          title={`${activeTab.toUpperCase()} PAYOUT HISTORY`}
          color={colors.primary}
        />

        {/* Breakdown details */}
        <Card style={styles.breakdownCard}>
          <Text style={[styles.breakdownTitle, { color: colors.textPrimary }]}>Earnings breakdown</Text>
          <View style={styles.breakdownRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Daily average payout:</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 13 }}>₹76.00</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Weekly net earnings:</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 13 }}>
              ₹{driverStats?.earnings.weekly.toFixed(2) || '0.00'}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Completed deliveries:</Text>
            <Text style={{ color: colors.textPrimary, fontWeight: 'bold', fontSize: 13 }}>
              {driverStats?.totalDeliveries || 0}
            </Text>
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
  scrollContainer: {
    padding: 16,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  summaryValue: {
    fontSize: 34,
    fontWeight: 'bold',
    marginVertical: 6,
  },
  summaryHint: {
    fontSize: 11,
    fontWeight: '500',
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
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
  breakdownCard: {
    marginBottom: 24,
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
});
