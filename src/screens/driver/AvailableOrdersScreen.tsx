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
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function AvailableOrdersScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { availableOrders, setAvailableOrders } = useOrderStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const fetchAvailableOrders = async () => {
    try {
      const response = await apiClient.get('/orders/available');
      if (response.data && response.data.success) {
        setAvailableOrders(response.data.data);
      }
    } catch (err: any) {
      console.error('[Available Orders] Error fetching available shipments:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAvailableOrders();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAvailableOrders();
  };

  const handleAcceptOrder = async (orderId: string) => {
    setAcceptingId(orderId);
    try {
      const response = await apiClient.post('/orders/accept', { orderId });
      if (response.data && response.data.success) {
        Alert.alert(
          'Job Accepted',
          'This delivery request has been successfully assigned to you. Open Dashboard to start navigation.',
          [{ text: 'Dashboard', onPress: () => navigation.navigate('DriverDashboardTab') }]
        );
        // Remove from local listing
        setAvailableOrders(availableOrders.filter((o) => o._id !== orderId));
      } else {
        Alert.alert('Failed', response.data.message || 'Failed to accept delivery.');
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err.response?.data?.message || 'Server error.');
    } finally {
      setAcceptingId(null);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Find Deliveries" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Find Deliveries" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Available Requests ({availableOrders.length})</Text>

        {availableOrders.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '500', textAlign: 'center' }}>
              No available shipments found nearby. Check back later or pull to refresh.
            </Text>
          </View>
        ) : (
          availableOrders.map((item) => (
            <Card key={item._id}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={[styles.packageName, { color: colors.textPrimary }]}>{item.packageName}</Text>
                  <Text style={[styles.packageType, { color: colors.textSecondary }]}>
                    Category: {item.packageType} | Weight: {item.weight} kg
                  </Text>
                </View>
                <Text style={[styles.payoutValue, { color: colors.success }]}>₹{item.price.toFixed(2)}</Text>
              </View>

              <View style={styles.routeDetails}>
                <Text style={[styles.routeLine, { color: colors.textSecondary }]}>📍 Pickup: {item.pickupAddress.address}</Text>
                <Text style={[styles.routeLine, { color: colors.textSecondary, marginTop: 4 }]}>🏁 Drop: {item.deliveryAddress.address}</Text>
              </View>

              {item.deliveryInstructions ? (
                <View style={[styles.instructionsBlock, { backgroundColor: colors.surfaceVariant }]}>
                  <Text style={[styles.instructionsText, { color: colors.textSecondary }]}>
                    Instructions: {item.deliveryInstructions}
                  </Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.acceptBtn, { backgroundColor: colors.primary }]}
                onPress={() => handleAcceptOrder(item._id)}
                disabled={acceptingId !== null}
                activeOpacity={0.8}
              >
                {acceptingId === item._id ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.acceptText}>Accept & Route Shipment</Text>
                )}
              </TouchableOpacity>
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
  sectionHeading: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  emptyBox: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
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
  packageType: {
    fontSize: 10,
    marginTop: 2,
  },
  payoutValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  routeDetails: {
    marginVertical: 12,
  },
  routeLine: {
    fontSize: 12,
  },
  instructionsBlock: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  acceptBtn: {
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
