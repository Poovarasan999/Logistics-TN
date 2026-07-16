import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Button, ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Header from '../../components/common/Header';
import { useOrderStore, OrderDetail } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

const { width } = Dimensions.get('window');

const HISTORY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'pending', label: 'Pending' },
];

export default function ShipmentHistoryScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();
  const setActiveOrder = useOrderStore((state) => state.setActiveOrder);

  const [activeTab, setActiveTab] = useState<string>('all');

  // React Query cached fetch
  const { data: orders = [], isLoading, refetch, isRefetching } = useQuery<OrderDetail[]>({
    queryKey: ['customerOrders'],
    queryFn: async () => {
      const response = await apiClient.get('/orders');
      return response.data.data;
    },
  });

  // Filter orders locally based on selected tab
  const getFilteredOrders = () => {
    switch (activeTab) {
      case 'in_transit':
        return orders.filter((o) => ['driver_assigned', 'in_transit'].includes(o.status));
      case 'delivered':
        return orders.filter((o) => o.status === 'delivered');
      case 'cancelled':
        return orders.filter((o) => o.status === 'cancelled');
      case 'pending':
        return orders.filter((o) => o.status === 'created');
      case 'all':
      default:
        return orders;
    }
  };

  const filteredOrders = getFilteredOrders();

  const getStatusDetails = (status: string) => {
    switch (status) {
      case 'created':
        return { label: 'Created', color: colors.warning, bg: 'rgba(237, 108, 2, 0.08)' };
      case 'driver_assigned':
        return { label: 'Allocated', color: colors.secondary, bg: 'rgba(0, 137, 123, 0.08)' };
      case 'in_transit':
        return { label: 'In Transit', color: colors.primary, bg: 'rgba(21, 101, 192, 0.08)' };
      case 'delivered':
        return { label: 'Delivered', color: colors.success, bg: 'rgba(46, 125, 50, 0.08)' };
      case 'cancelled':
        return { label: 'Cancelled', color: colors.error, bg: 'rgba(211, 47, 47, 0.08)' };
      default:
        return { label: status, color: colors.textSecondary, bg: colors.surfaceVariant };
    }
  };

  const renderItem = ({ item, index }: { item: OrderDetail; index: number }) => {
    const statusDetails = getStatusDetails(item.status);
    const dateStr = new Date(item.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return (
      <Animated.View entering={FadeInDown.delay(index * 40).duration(350)}>
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content>
            <View style={styles.cardHeader}>
              <View>
                <Text style={[styles.consignmentLabel, { color: colors.textPlaceholder }]}>CONSIGNMENT NO.</Text>
                <Text style={[styles.consignmentVal, { color: colors.textPrimary }]}>
                  #{item._id.toUpperCase()}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusDetails.bg }]}>
                <Text style={[styles.statusText, { color: statusDetails.color }]}>{statusDetails.label}</Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.detailsRow}>
              <View style={styles.detailItem}>
                <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>BOOKED DATE</Text>
                <Text style={[styles.detailVal, { color: colors.textPrimary }]}>{dateStr}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>WEIGHT</Text>
                <Text style={[styles.detailVal, { color: colors.textPrimary }]}>{item.weight} kg</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>AMOUNT</Text>
                <Text style={[styles.detailVal, { color: colors.textPrimary, fontWeight: 'bold' }]}>₹{item.price}</Text>
              </View>
            </View>

            <View style={styles.actionRow}>
              <Button
                mode="contained-tonal"
                style={styles.detailsBtn}
                labelStyle={{ fontSize: 12, fontWeight: '700' }}
                onPress={() => {
                  setActiveOrder(item);
                  navigation.navigate('ShipmentDetails', { orderId: item._id });
                }}
              >
                View Details
              </Button>
            </View>
          </Card.Content>
        </Card>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Shipment History" />

      {/* Tabs */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {HISTORY_TABS.map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tabButton,
                  isSelected && [styles.activeTabButton, { borderBottomColor: colors.primary }],
                ]}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: isSelected ? colors.primary : colors.textSecondary,
                      fontWeight: isSelected ? '800' : '500',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* List */}
      {isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={isRefetching}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="history" size={48} color={colors.textPlaceholder} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Bookings Found</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                There are currently no shipments registered in this status.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    borderBottomWidth: 1,
    height: 48,
  },
  tabScroll: {
    paddingHorizontal: 16,
    gap: 18,
  },
  tabButton: {
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomWidth: 3,
  },
  tabLabel: {
    fontSize: 13,
  },
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  consignmentLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  consignmentVal: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  detailVal: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
  },
  detailsBtn: {
    flex: 1,
    borderRadius: 10,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    textAlign: 'center',
    gap: 12,
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
