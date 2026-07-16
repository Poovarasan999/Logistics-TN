import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Badge, IconButton } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import Animated, {
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore, OrderDetail } from '../../store/orderStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

const { width } = Dimensions.get('window');

// Skeleton Loader Component
const SkeletonCard = ({ colors }: any) => (
  <View style={[styles.skeletonCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <View style={[styles.skeletonLine, { width: '40%', backgroundColor: colors.surfaceVariant }]} />
    <View style={[styles.skeletonLine, { width: '80%', height: 16, backgroundColor: colors.surfaceVariant, marginVertical: 8 }]} />
    <View style={[styles.skeletonLine, { width: '60%', backgroundColor: colors.surfaceVariant }]} />
  </View>
);

export default function CustomerDashboard({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();

  const { user } = useAuthStore();
  const setOrders = useOrderStore((state) => state.setOrders);
  const setActiveOrder = useOrderStore((state) => state.setActiveOrder);
  const unreadCount = useNotificationStore((state) => state.unreadCount);

  // TanStack Query for dynamic data fetching
  const {
    data: orders = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<OrderDetail[]>({
    queryKey: ['customerOrders'],
    queryFn: async () => {
      const response = await apiClient.get('/orders');
      return response.data.data;
    },
    refetchInterval: 10000, // poll every 10s for live delivery updates
  });

  // Sync TanStack Query results to Zustand Store
  useEffect(() => {
    if (orders) {
      setOrders(orders);
    }
  }, [orders]);

  // Statistics calculation
  const totalShipments = orders.length;
  const activeShipments = orders.filter((o) =>
    ['created', 'driver_assigned', 'in_transit'].includes(o.status)
  ).length;
  const deliveredShipments = orders.filter((o) => o.status === 'delivered').length;
  const pendingPaymentAmount = orders
    .filter((o) => o.paymentStatus === 'pending' && o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.price, 0);

  // Get status details (label & color)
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

  const handleTrack = (order: OrderDetail) => {
    setActiveOrder(order);
    navigation.navigate('Tracking');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
      />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            paddingTop: Math.max(insets?.top || 0, 16),
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={styles.profileRow}>
            <Avatar.Text
              size={40}
              label={user?.name?.slice(0, 2).toUpperCase() || 'CU'}
              style={{ backgroundColor: colors.primaryContainer }}
              labelStyle={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}
            />
            <View style={styles.welcomeTextGroup}>
              <Text style={[styles.greeting, { color: colors.textSecondary }]}>Hello,</Text>
              <Text style={[styles.customerName, { color: colors.textPrimary }]} numberOfLines={1}>
                {user?.name || 'Valued Customer'}
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate('NotificationsTab')}
              activeOpacity={0.75}
              style={styles.notifWrapper}
            >
              <MaterialCommunityIcons name="bell-outline" size={24} color={colors.textPrimary} />
              {unreadCount > 0 && (
                <Badge style={[styles.badge, { backgroundColor: colors.error }]} size={16}>
                  {unreadCount}
                </Badge>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Core Actions */}
        <Animated.View entering={FadeInUp.delay(100).duration(500)} style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('CreateShipment')}
          >
            <View style={styles.actionInner}>
              <View style={styles.actionIconBg}>
                <MaterialCommunityIcons name="package-variant-closed" size={32} color="#FFF" />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>Book Shipment</Text>
                <Text style={styles.actionDesc}>Schedule cargo delivery instantly</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color="#FFF" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryActionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Tracking')}
          >
            <View style={styles.actionInner}>
              <View style={[styles.actionIconBgSecondary, { backgroundColor: colors.primaryContainer }]}>
                <MaterialCommunityIcons name="magnify" size={22} color={colors.primary} />
              </View>
              <Text style={[styles.secondaryActionText, { color: colors.textPrimary }]}>Track Shipment</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Quick Summary Cards */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Overview Summary</Text>
        </View>

        <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.gridContainer}>
          {/* Card 1: Total */}
          <View style={[styles.gridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="cube-outline" size={20} color={colors.primary} />
            <Text style={[styles.gridCount, { color: colors.textPrimary }]}>{totalShipments}</Text>
            <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>Total Booked</Text>
          </View>

          {/* Card 2: Active */}
          <View style={[styles.gridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="truck-delivery-outline" size={20} color={colors.warning} />
            <Text style={[styles.gridCount, { color: colors.textPrimary }]}>{activeShipments}</Text>
            <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>In Transit</Text>
          </View>

          {/* Card 3: Delivered */}
          <View style={[styles.gridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="checkbox-marked-circle-outline" size={20} color={colors.success} />
            <Text style={[styles.gridCount, { color: colors.textPrimary }]}>{deliveredShipments}</Text>
            <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>Delivered</Text>
          </View>

          {/* Card 4: Pending Pay */}
          <View style={[styles.gridCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="wallet-outline" size={20} color={colors.error} />
            <Text style={[styles.gridCount, { color: colors.textPrimary }]}>₹{pendingPaymentAmount}</Text>
            <Text style={[styles.gridLabel, { color: colors.textSecondary }]}>Unpaid Fees</Text>
          </View>
        </Animated.View>

        {/* Recent Shipments Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Bookings</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ShipmentHistoryTab')} activeOpacity={0.7}>
            <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={{ gap: 12 }}>
            <SkeletonCard colors={colors} />
            <SkeletonCard colors={colors} />
            <SkeletonCard colors={colors} />
          </View>
        ) : orders.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="package-variant" size={48} color={colors.textPlaceholder} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Shipments Yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Your scheduled deliveries will appear here. Book a shipment to get started.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12, marginBottom: 20 }}>
            {orders.slice(0, 5).map((item, index) => {
              const statusDetails = getStatusDetails(item.status);
              const formattedDate = new Date(item.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <Animated.View
                  entering={FadeInDown.delay(100 + index * 50).duration(400)}
                  key={item._id}
                  style={[styles.shipmentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={[styles.consignmentLabel, { color: colors.textPlaceholder }]}>
                        CONSIGNMENT NO.
                      </Text>
                      <Text style={[styles.consignmentNum, { color: colors.textPrimary }]}>
                        #{item._id.slice(-8).toUpperCase()}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusDetails.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: statusDetails.color }]}>
                        {statusDetails.label}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.cardDivider, { backgroundColor: colors.border }]} />

                  <View style={styles.cardDetailsRow}>
                    <View style={styles.detailItem}>
                      <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>DATE</Text>
                      <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{formattedDate}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>WEIGHT</Text>
                      <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{item.weight} kg</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>AMOUNT</Text>
                      <Text style={[styles.detailValue, { color: colors.textPrimary, fontWeight: '700' }]}>
                        ₹{item.price}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardFooterActions}>
                    <TouchableOpacity
                      style={[styles.trackBtn, { backgroundColor: colors.primaryContainer }]}
                      onPress={() => handleTrack(item)}
                      activeOpacity={0.75}
                    >
                      <MaterialCommunityIcons name="crosshairs-gps" size={16} color={colors.primary} />
                      <Text style={[styles.trackBtnText, { color: colors.primary }]}>Track Live</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.detailsBtn, { borderColor: colors.border }]}
                      onPress={() => navigation.navigate('ShipmentDetails', { orderId: item._id })}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.detailsBtnText, { color: colors.textPrimary }]}>View Details</Text>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  welcomeTextGroup: {
    justifyContent: 'center',
  },
  greeting: {
    fontSize: 12,
    fontWeight: '500',
  },
  customerName: {
    fontSize: 16,
    fontWeight: '800',
    width: width * 0.45,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notifWrapper: {
    position: 'relative',
    padding: 6,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  scrollBody: {
    padding: 20,
    paddingBottom: 40,
  },
  actionsContainer: {
    gap: 12,
    marginBottom: 28,
  },
  primaryActionBtn: {
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  actionInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  actionIconBgSecondary: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionTextGroup: {
    flex: 1,
  },
  actionTitle: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  actionDesc: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  secondaryActionBtn: {
    borderRadius: 14,
    borderWidth: 1.2,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  secondaryActionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '700',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCard: {
    width: (width - 52) / 2,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  gridCount: {
    fontSize: 18,
    fontWeight: '800',
  },
  gridLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  shipmentCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  consignmentLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  consignmentNum: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardDivider: {
    height: 1,
    marginVertical: 12,
    opacity: 0.8,
  },
  cardDetailsRow: {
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
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  cardFooterActions: {
    flexDirection: 'row',
    gap: 10,
  },
  trackBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trackBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  detailsBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    padding: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    textAlign: 'center',
    gap: 12,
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
  skeletonCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    height: 140,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 12,
    borderRadius: 4,
  },
});
