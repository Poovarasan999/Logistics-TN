import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function AdminDashboard() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);

  const fetchAdminStats = async () => {
    try {
      const response = await apiClient.get('/admin/analytics');
      if (response.data && response.data.success) {
        setStats(response.data.data);
      }
    } catch (err: any) {
      console.error('[Admin stats] Error fetching system statistics:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAdminStats();
  };

  const handleApproveDriver = async (driverId: string, approve: boolean) => {
    setActioningId(driverId);
    try {
      const response = await apiClient.post('/admin/approve-driver', {
        driverId,
        approve,
      });

      if (response.data && response.data.success) {
        Alert.alert('Success', `Driver status updated successfully.`);
        // Refresh dashboard list
        fetchAdminStats();
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err.response?.data?.message || 'Verification update failed.');
    } finally {
      setActioningId(null);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Admin Suite" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Admin Suite" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {/* Global Analytics Grid */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>System Summary</Text>
        <View style={styles.grid}>
          <Card style={styles.gridItem}>
            <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>TOTAL REVENUE</Text>
            <Text style={[styles.itemVal, { color: colors.success }]}>₹{stats?.totalRevenue.toFixed(2) || '0.00'}</Text>
          </Card>

          <Card style={styles.gridItem}>
            <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>TOTAL SHIPMENTS</Text>
            <Text style={[styles.itemVal, { color: colors.primary }]}>{stats?.totalOrders || 0}</Text>
          </Card>

          <Card style={styles.gridItem}>
            <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>CUSTOMERS</Text>
            <Text style={[styles.itemVal, { color: colors.textPrimary }]}>{stats?.totalCustomers || 0}</Text>
          </Card>

          <Card style={styles.gridItem}>
            <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>DRIVERS</Text>
            <Text style={[styles.itemVal, { color: colors.textPrimary }]}>{stats?.totalDrivers || 0}</Text>
          </Card>
        </View>

        {/* Pending Driver Approvals */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 16 }]}>Pending Drivers Verification</Text>
        {(!stats?.pendingDrivers || stats.pendingDrivers.length === 0) ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
              No pending driver applications at this time.
            </Text>
          </View>
        ) : (
          stats.pendingDrivers.map((driver: any) => (
            <Card key={driver._id} style={styles.driverCard}>
              <View style={styles.driverDetails}>
                <Text style={[styles.driverName, { color: colors.textPrimary }]}>{driver.user?.name}</Text>
                <Text style={[styles.driverMeta, { color: colors.textSecondary }]}>Email: {driver.user?.email}</Text>
                <Text style={[styles.driverMeta, { color: colors.textSecondary }]}>Phone: {driver.user?.mobile}</Text>
                <Text style={[styles.driverMeta, { color: colors.textSecondary }]}>License Plate: {driver.licensePlate}</Text>
                <Text style={[styles.driverMeta, { color: colors.textSecondary }]}>Vehicle Segment: {driver.vehicleType}</Text>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.rejectBtn, { borderColor: colors.error }]}
                  onPress={() => handleApproveDriver(driver._id, false)}
                  disabled={actioningId !== null}
                >
                  <Text style={{ color: colors.error, fontSize: 11, fontWeight: 'bold' }}>SUSPEND</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.approveBtn, { backgroundColor: colors.success }]}
                  onPress={() => handleApproveDriver(driver._id, true)}
                  disabled={actioningId !== null}
                >
                  {actioningId === driver._id ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Text style={styles.btnText}>VERIFY & APPROVE</Text>
                  )}
                </TouchableOpacity>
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
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    paddingVertical: 16,
    alignItems: 'center',
    marginVertical: 4,
  },
  itemLabel: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  itemVal: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  emptyBox: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  driverCard: {
    padding: 14,
  },
  driverDetails: {
    marginBottom: 12,
  },
  driverName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  driverMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 0.5,
    borderTopColor: '#eee',
    paddingTop: 12,
  },
  approveBtn: {
    height: 32,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  rejectBtn: {
    height: 32,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
});
