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
import { useOrderStore, OrderDetail } from '../../store/orderStore';
import { useUserStore } from '../../store/userStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient, API_BASE_URL } from '../../api/client';
import io from 'socket.io-client';

const statusFilters = ['all', 'created', 'driver_assigned', 'in_transit', 'delivered', 'cancelled'];

export default function AdminOrderManagement() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { orders, setOrders } = useOrderStore();
  const { driversList, setDriversList } = useUserStore();

  const [activeFilter, setActiveFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // States for manual assignment modal/drawer simulation
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);

  const fetchOrdersAndDrivers = async () => {
    try {
      // 1. Fetch system orders
      const ordersRes = await apiClient.get('/orders');
      if (ordersRes.data && ordersRes.data.success) {
        setOrders(ordersRes.data.data);
      }

      // 2. Fetch approved drivers
      const driversRes = await apiClient.get('/admin/drivers');
      if (driversRes.data && driversRes.data.success) {
        // Only show approved drivers who are online/available
        const approvedDrivers = driversRes.data.data.filter((d: any) => d.status === 'approved');
        setDriversList(approvedDrivers);
      }
    } catch (err: any) {
      console.error('[Admin Orders] Failed to fetch lists:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrdersAndDrivers();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchOrdersAndDrivers();
  };

  const handleManualAssign = async (driverUserId: string, driverName: string) => {
    if (!selectedOrderId) return;
    setIsAssigning(true);

    try {
      const response = await apiClient.post('/orders/assign', {
        orderId: selectedOrderId,
        driverId: driverUserId,
      });

      if (response.data && response.data.success) {
        Alert.alert('Driver Assigned', `Shipment has been successfully assigned to ${driverName}.`);
        
        // Notify client and driver via sockets
        const socket = io(API_BASE_URL);
        socket.emit('order_status_changed', {
          orderId: selectedOrderId,
          status: 'driver_assigned',
          title: 'Driver Assigned',
          description: `Courier ${driverName} has been assigned to transport your order.`,
        });
        socket.disconnect();

        setSelectedOrderId(null);
        fetchOrdersAndDrivers(); // Sync state
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err.response?.data?.message || 'Assignment failed.');
    } finally {
      setIsAssigning(false);
    }
  };

  const getFilteredOrders = () => {
    if (activeFilter === 'all') return orders;
    return orders.filter((o) => o.status === activeFilter);
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Manage Shipments" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Manage Shipments" />

      {/* Filter Horizontal Scroll */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {statusFilters.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterBadge,
                { borderColor: colors.border, backgroundColor: activeFilter === filter ? colors.primary : colors.surfaceVariant },
              ]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text style={{ color: activeFilter === filter ? '#FFF' : colors.textSecondary, fontSize: 11, fontWeight: 'bold' }}>
                {filter.toUpperCase().replace('_', ' ')}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {getFilteredOrders().length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
              No shipments found matching: {activeFilter.toUpperCase().replace('_', ' ')}
            </Text>
          </View>
        ) : (
          getFilteredOrders().map((order) => (
            <Card key={order._id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={[styles.packageName, { color: colors.textPrimary }]}>{order.packageName}</Text>
                  <Text style={[styles.orderId, { color: colors.textSecondary }]}>ID: {order._id.substring(18).toUpperCase()}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: colors.primaryContainer }]}>
                  <Text style={[styles.statusText, { color: colors.primary }]}>
                    {order.status.toUpperCase().replace('_', ' ')}
                  </Text>
                </View>
              </View>

              <View style={styles.infoBlock}>
                <Text style={[styles.infoLine, { color: colors.textSecondary }]}>👤 Customer: {order.customer?.name}</Text>
                <Text style={[styles.infoLine, { color: colors.textSecondary, marginTop: 4 }]}>
                  🚗 Driver: {order.driver ? order.driver.name : 'Unassigned'}
                </Text>
                <Text style={[styles.infoLine, { color: colors.textSecondary, marginTop: 4 }]}>💰 Cost: ₹{order.price.toFixed(2)}</Text>
              </View>

              {/* Assignment Controls */}
              {order.status === 'created' && !order.driver && (
                <View style={[styles.assignBlock, { borderTopColor: colors.border }]}>
                  {selectedOrderId === order._id ? (
                    <View style={styles.pickerPanel}>
                      <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>Choose Available Driver:</Text>
                      {driversList.length === 0 ? (
                        <Text style={{ color: colors.textSecondary, fontSize: 11, fontStyle: 'italic', marginVertical: 6 }}>
                          No approved drivers found. Approve drivers in Dashboard.
                        </Text>
                      ) : (
                        driversList.map((driver) => (
                          <TouchableOpacity
                            key={driver._id}
                            style={[styles.driverSelectItem, { backgroundColor: colors.surfaceVariant }]}
                            onPress={() => handleManualAssign(driver.user?._id, driver.user?.name)}
                          >
                            <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: 'bold' }}>
                              👤 {driver.user?.name}
                            </Text>
                            <Text style={{ color: colors.textSecondary, fontSize: 10, marginTop: 2 }}>
                              Plate: {driver.licensePlate} ({driver.vehicleType})
                            </Text>
                          </TouchableOpacity>
                        ))
                      )}
                      <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelectedOrderId(null)}>
                        <Text style={{ color: colors.error, fontSize: 12, fontWeight: 'bold' }}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.assignBtn, { backgroundColor: colors.primary }]}
                      onPress={() => setSelectedOrderId(order._id)}
                    >
                      <Text style={styles.btnText}>Assign Driver Manually</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterContainer: {
    paddingTop: 16,
    paddingBottom: 4,
  },
  filterScroll: {
    paddingHorizontal: 16,
  },
  filterBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  scrollContainer: {
    padding: 16,
  },
  emptyBox: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  card: {
    padding: 14,
    marginVertical: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  packageName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  orderId: {
    fontSize: 10,
    marginTop: 2,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  infoBlock: {
    marginVertical: 12,
  },
  infoLine: {
    fontSize: 12,
  },
  assignBlock: {
    borderTopWidth: 0.5,
    paddingTop: 12,
    marginTop: 4,
  },
  assignBtn: {
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  pickerPanel: {
    padding: 8,
  },
  pickerTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  driverSelectItem: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
  },
  cancelBtn: {
    alignItems: 'center',
    marginTop: 8,
    padding: 6,
  },
});
