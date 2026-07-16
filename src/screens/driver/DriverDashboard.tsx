import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import CustomChart from '../../components/common/CustomChart';
import { useOrderStore, OrderDetail } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function DriverDashboard({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { orders, setOrders, driverStats, setDriverStats, setActiveOrder } = useOrderStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(false);

  // Advanced trending state
  const [trendMetric, setTrendMetric] = useState<'earnings' | 'deliveries' | 'hours'>('earnings');
  const [trendPeriod, setTrendPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const getTrendData = () => {
    if (trendMetric === 'earnings') {
      if (trendPeriod === 'daily') {
        return [
          { label: 'Mon', value: 450 },
          { label: 'Tue', value: 650 },
          { label: 'Wed', value: 1200 },
          { label: 'Thu', value: 900 },
          { label: 'Fri (Today)', value: driverStats?.earnings.daily || 0 },
        ];
      } else if (trendPeriod === 'weekly') {
        return [
          { label: 'Wk 1', value: 3800 },
          { label: 'Wk 2', value: 4900 },
          { label: 'Wk 3', value: 3200 },
          { label: 'Wk 4 (Current)', value: driverStats?.earnings.weekly || 0 },
        ];
      } else {
        return [
          { label: 'Mar', value: 18500 },
          { label: 'Apr', value: 16000 },
          { label: 'May', value: 14200 },
          { label: 'Jun (Current)', value: driverStats?.earnings.total || 0 },
        ];
      }
    } else if (trendMetric === 'deliveries') {
      if (trendPeriod === 'daily') {
        return [
          { label: 'Mon', value: 2 },
          { label: 'Tue', value: 3 },
          { label: 'Wed', value: 5 },
          { label: 'Thu', value: 4 },
          { label: 'Fri (Today)', value: driverStats?.totalDeliveries || 0 },
        ];
      } else if (trendPeriod === 'weekly') {
        return [
          { label: 'Wk 1', value: 12 },
          { label: 'Wk 2', value: 18 },
          { label: 'Wk 3', value: 10 },
          { label: 'Wk 4 (Current)', value: driverStats?.totalDeliveries || 0 },
        ];
      } else {
        return [
          { label: 'Mar', value: 58 },
          { label: 'Apr', value: 48 },
          { label: 'May', value: 45 },
          { label: 'Jun (Current)', value: driverStats?.totalDeliveries || 0 },
        ];
      }
    } else {
      if (trendPeriod === 'daily') {
        return [
          { label: 'Mon', value: 6 },
          { label: 'Tue', value: 8 },
          { label: 'Wed', value: 9 },
          { label: 'Thu', value: 7 },
          { label: 'Fri (Today)', value: 5 },
        ];
      } else if (trendPeriod === 'weekly') {
        return [
          { label: 'Wk 1', value: 30 },
          { label: 'Wk 2', value: 40 },
          { label: 'Wk 3', value: 35 },
          { label: 'Wk 4 (Current)', value: 38 },
        ];
      } else {
        return [
          { label: 'Mar', value: 155 },
          { label: 'Apr', value: 135 },
          { label: 'May', value: 120 },
          { label: 'Jun (Current)', value: 145 },
        ];
      }
    }
  };

  const fetchDriverData = async () => {
    try {
      // 1. Fetch assigned driver orders
      const ordersRes = await apiClient.get('/orders');
      if (ordersRes.data && ordersRes.data.success) {
        setOrders(ordersRes.data.data);
      }

      // 2. Fetch driver stats
      const statsRes = await apiClient.get('/orders/driver/stats');
      if (statsRes.data && statsRes.data.success) {
        setDriverStats(statsRes.data.data);
        setIsOnline(statsRes.data.data.isOnline);
      }
    } catch (err: any) {
      console.error('[Driver Dashboard] Error fetching details:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDriverData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDriverData();
  };

  const handleToggleOnline = async (value: boolean) => {
    try {
      const response = await apiClient.post('/orders/driver/toggle-status', { isOnline: value });
      if (response.data && response.data.success) {
        setIsOnline(value);
        if (driverStats) {
          setDriverStats({ ...driverStats, isOnline: value });
        }
        Alert.alert('Status Updated', `You are now ${value ? 'Online' : 'Offline'}`);
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', 'Failed to toggle status.');
    }
  };

  const handleNavigateToJob = (order: OrderDetail) => {
    setActiveOrder(order);
    navigation.navigate('RouteNavigation');
  };

  // Find active orders assigned to the driver
  const assignedJobs = orders.filter((o) => ['driver_assigned', 'in_transit'].includes(o.status));

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Driver Hub" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Driver Hub" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {/* Online/Offline Banner Card */}
        <Card style={[styles.statusCard, { borderColor: isOnline ? colors.success : colors.border }]}>
          <View>
            <Text style={[styles.statusTitle, { color: colors.textPrimary }]}>
              {isOnline ? '🟢 ONLINE & ACTIVE' : '⚪ GO ONLINE'}
            </Text>
            <Text style={[styles.statusSub, { color: colors.textSecondary }]}>
              {isOnline ? 'You are visible for available cargo orders' : 'Toggle switch to receive shipment requests'}
            </Text>
          </View>
          <Switch
            value={isOnline}
            onValueChange={handleToggleOnline}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFF"
          />
        </Card>

        {/* Driver Earnings Widget */}
        <View style={styles.statsRow}>
          <Card style={styles.statBox}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>TODAY'S EARNINGS</Text>
            <Text style={[styles.statValue, { color: colors.primary }]}>₹{driverStats?.earnings.daily.toFixed(2) || '0.00'}</Text>
          </Card>
          <Card style={styles.statBox}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>DELIVERIES</Text>
            <Text style={[styles.statValue, { color: colors.success }]}>{driverStats?.totalDeliveries || 0}</Text>
          </Card>
        </View>

        {/* Advanced Trending Section */}
        <Card style={styles.trendCard}>
          <View style={styles.trendHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name="chart-bell-curve-cumulative" size={20} color={colors.primary} />
              <Text style={[styles.trendTitle, { color: colors.textPrimary }]}>Live Performance Analytics</Text>
            </View>
          </View>

          {/* Sub-selector row for metric and period */}
          <View style={styles.selectorRow}>
            {/* Metric Segment: Payouts vs Deliveries vs Hours */}
            <View style={[styles.miniSegment, { backgroundColor: colors.surfaceVariant }]}>
              <TouchableOpacity
                style={[styles.miniSegmentBtn, trendMetric === 'earnings' && { backgroundColor: colors.surface }]}
                onPress={() => setTrendMetric('earnings')}
              >
                <Text style={[styles.miniSegmentText, { color: trendMetric === 'earnings' ? colors.primary : colors.textSecondary }]}>
                  Payouts
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.miniSegmentBtn, trendMetric === 'deliveries' && { backgroundColor: colors.surface }]}
                onPress={() => setTrendMetric('deliveries')}
              >
                <Text style={[styles.miniSegmentText, { color: trendMetric === 'deliveries' ? colors.primary : colors.textSecondary }]}>
                  Deliveries
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.miniSegmentBtn, trendMetric === 'hours' && { backgroundColor: colors.surface }]}
                onPress={() => setTrendMetric('hours')}
              >
                <Text style={[styles.miniSegmentText, { color: trendMetric === 'hours' ? colors.primary : colors.textSecondary }]}>
                  Hours
                </Text>
              </TouchableOpacity>
            </View>

            {/* Period Segment: Daily vs Weekly vs Monthly */}
            <View style={[styles.miniSegment, { backgroundColor: colors.surfaceVariant }]}>
              <TouchableOpacity
                style={[styles.miniSegmentBtn, trendPeriod === 'daily' && { backgroundColor: colors.surface }]}
                onPress={() => setTrendPeriod('daily')}
              >
                <Text style={[styles.miniSegmentText, { color: trendPeriod === 'daily' ? colors.primary : colors.textSecondary }]}>
                  Daily
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.miniSegmentBtn, trendPeriod === 'weekly' && { backgroundColor: colors.surface }]}
                onPress={() => setTrendPeriod('weekly')}
              >
                <Text style={[styles.miniSegmentText, { color: trendPeriod === 'weekly' ? colors.primary : colors.textSecondary }]}>
                  Weekly
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.miniSegmentBtn, trendPeriod === 'monthly' && { backgroundColor: colors.surface }]}
                onPress={() => setTrendPeriod('monthly')}
              >
                <Text style={[styles.miniSegmentText, { color: trendPeriod === 'monthly' ? colors.primary : colors.textSecondary }]}>
                  Monthly
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <CustomChart
            type={trendMetric === 'deliveries' ? 'bar' : 'line'}
            data={getTrendData()}
            height={150}
            color={
              trendMetric === 'earnings'
                ? colors.primary
                : trendMetric === 'deliveries'
                ? colors.success
                : colors.warning
            }
          />
        </Card>

        {/* Assigned Shipments */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Assigned Shipments</Text>
        {assignedJobs.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No active shipments assigned.</Text>
            <TouchableOpacity
              style={[styles.findJobsBtn, { backgroundColor: colors.primary }]}
              onPress={() => navigation.navigate('AvailableOrdersTab')}
            >
              <Text style={styles.btnText}>Find Available Jobs</Text>
            </TouchableOpacity>
          </View>
        ) : (
          assignedJobs.map((item) => (
            <Card key={item._id} onPress={() => handleNavigateToJob(item)}>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={[styles.orderTitle, { color: colors.textPrimary }]}>{item.packageName}</Text>
                  <Text style={[styles.orderMeta, { color: colors.textSecondary }]}>Payout: ₹{item.price.toFixed(2)}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: colors.primaryContainer }]}>
                  <Text style={[styles.badgeText, { color: colors.primary }]}>
                    {item.status.toUpperCase().replace('_', ' ')}
                  </Text>
                </View>
              </View>

              <View style={styles.addressBlock}>
                <Text style={[styles.addressText, { color: colors.textSecondary }]}>📍 Pickup: {item.pickupAddress.address}</Text>
                <Text style={[styles.addressText, { color: colors.textSecondary, marginTop: 4 }]}>🏁 Drop: {item.deliveryAddress.address}</Text>
              </View>

              <View style={[styles.orderFooter, { borderTopColor: colors.border }]}>
                <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 12 }}>OPEN NAVIGATION & ROUTE →</Text>
              </View>
            </Card>
          ))
        )}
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
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  statusSub: {
    fontSize: 10,
    marginTop: 2,
    maxWidth: '80%',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: 14,
    marginVertical: 0,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginVertical: 12,
  },
  emptyContainer: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    marginBottom: 16,
    fontWeight: '500',
  },
  findJobsBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  orderMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  addressBlock: {
    marginVertical: 12,
  },
  addressText: {
    fontSize: 12,
  },
  orderFooter: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
  },
  trendCard: {
    padding: 14,
    marginBottom: 16,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  trendTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  selectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  miniSegment: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2.5,
    width: '48%',
  },
  miniSegmentBtn: {
    flex: 1,
    borderRadius: 6,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniSegmentText: {
    fontSize: 8.5,
    fontWeight: 'bold',
  },
});
