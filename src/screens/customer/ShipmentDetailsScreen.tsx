import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Button, Divider, Avatar, ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import Header from '../../components/common/Header';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';
import { OrderDetail } from '../../store/orderStore';

const { width } = Dimensions.get('window');

// 8-Stage Logistics Timeline
const TIMELINE_STAGES = [
  { key: 'created', label: 'Booking Confirmed', desc: 'Your booking has been successfully saved.' },
  { key: 'driver_assigned', label: 'Driver Assigned', desc: 'The nearest courier has been allocated.' },
  { key: 'picked_up', label: 'Parcel Picked Up', desc: 'Parcel collected from the pickup location.' },
  { key: 'weight_verified', label: 'Weight Verified', desc: 'Actual parcel weight measured and verified.' },
  { key: 'barcode_generated', label: 'Barcode Generated', desc: 'Shipment barcode label created.' },
  { key: 'in_transit', label: 'In Transit', desc: 'Moving towards destination terminal.' },
  { key: 'out_for_delivery', label: 'Out For Delivery', desc: 'Out for final doorstep handoff.' },
  { key: 'delivered', label: 'Delivered', desc: 'Parcel successfully signed and received.' },
];

export default function ShipmentDetailsScreen({ route, navigation }: any) {
  const { orderId } = route.params || { orderId: '' };
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();

  const [isSimulating, setIsSimulating] = useState(false);

  // TanStack query to fetch current details
  const { data: order, isLoading, refetch } = useQuery<OrderDetail>({
    queryKey: ['shipmentDetails', orderId],
    queryFn: async () => {
      const response = await apiClient.get('/orders');
      const list: OrderDetail[] = response.data.data;
      const found = list.find((o) => o._id === orderId);
      if (!found) throw new Error('Order not found');
      return found;
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Details" showBack onBackPress={() => navigation.goBack()} />
        <View style={styles.center}>
          <Text style={{ color: colors.textPrimary }}>Shipment details not found.</Text>
          <Button onPress={() => navigation.goBack()}>Go Back</Button>
        </View>
      </View>
    );
  }

  // Get index of the current status
  const getCurrentStageIndex = (status: string) => {
    switch (status) {
      case 'created':
        return 0;
      case 'driver_assigned':
        return 1;
      case 'picked_up':
        return 4; // Milestones 2 (picked up), 3 (weight verified), and 4 (barcode generated) are completed on pickup!
      case 'in_transit':
        return 5;
      case 'out_for_delivery':
        return 6;
      case 'delivered':
        return 7;
      case 'cancelled':
        return -1;
      default:
        return 0;
    }
  };

  const currentStageIndex = getCurrentStageIndex(order.status);

  // Check if a specific step is completed or active
  const getStepState = (index: number) => {
    if (order.status === 'cancelled') {
      return { completed: false, active: false };
    }
    // If status is picked_up, mark steps 2 (picked_up), 3 (weight_verified), and 4 (barcode_generated) as complete/active
    if (order.status === 'picked_up' && index < 4) {
      return { completed: true, active: false };
    }
    // If in_transit, mark picked_up, weight_verified, and barcode_generated as complete
    if (order.status === 'in_transit' && index < 5) {
      return { completed: true, active: false };
    }
    const isCompleted = index < currentStageIndex;
    const isActive = index === currentStageIndex;
    return { completed: isCompleted, active: isActive };
  };

  const handleCallDriver = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Phone Dialer', `Could not open dialer. Driver number is ${phone}`);
    });
  };

  const handleDownloadInvoice = () => {
    Alert.alert(
      'Invoice Saved',
      `Logistics Invoice for consignment #${order._id.slice(-8).toUpperCase()} downloaded successfully to storage.`,
      [{ text: 'Dismiss' }]
    );
  };

  const estDate = new Date(order.createdAt);
  estDate.setDate(estDate.getDate() + 3);
  const formattedEstDate = estDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Shipment Details" showBack onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Top Summary Card */}
        <Animated.View entering={FadeIn.duration(400)}>
          <Card style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
            <Card.Content>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={[styles.label, { color: colors.textPlaceholder }]}>CONSIGNMENT ID</Text>
                  <Text style={[styles.consignmentIdText, { color: colors.textPrimary }]}>
                    #{order._id.toUpperCase()}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        order.status === 'delivered'
                          ? 'rgba(46, 125, 50, 0.08)'
                          : order.status === 'cancelled'
                          ? 'rgba(211, 47, 47, 0.08)'
                          : 'rgba(21, 101, 192, 0.08)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color:
                          order.status === 'delivered'
                            ? colors.success
                            : order.status === 'cancelled'
                            ? colors.error
                            : colors.primary,
                      },
                    ]}
                  >
                    {order.status.replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
              </View>

              <Divider style={styles.cardDivider} />

              <View style={styles.detailsGrid}>
                <View style={styles.gridColumn}>
                  <Text style={[styles.label, { color: colors.textPlaceholder }]}>EST. DELIVERY</Text>
                  <Text style={[styles.gridVal, { color: colors.textPrimary }]}>{formattedEstDate}</Text>
                </View>
                <View style={styles.gridColumn}>
                  <Text style={[styles.label, { color: colors.textPlaceholder }]}>ACTUAL WEIGHT</Text>
                  <Text style={[styles.gridVal, { color: colors.textPrimary }]}>
                    {['picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(order.status)
                      ? `${order.weight} KG`
                      : 'Pending Scale'}
                  </Text>
                </View>
                <View style={styles.gridColumn}>
                  <Text style={[styles.label, { color: colors.textPlaceholder }]}>FARE AMOUNT</Text>
                  <Text style={[styles.gridVal, { color: colors.primary, fontWeight: '800' }]}>₹{order.price}</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        </Animated.View>

        {/* Driver Details Card (Conditional) */}
        {order.driver ? (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <Card style={[styles.driverCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
              <Card.Content style={styles.driverCardContent}>
                <Avatar.Icon
                  size={42}
                  icon="account-tie"
                  style={{ backgroundColor: colors.primaryContainer }}
                  color={colors.primary}
                />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[styles.label, { color: colors.textPlaceholder }]}>ASSIGNED COURIER</Text>
                  <Text style={[styles.driverName, { color: colors.textPrimary }]}>{order.driver.name}</Text>
                  <Text style={[styles.driverPhone, { color: colors.textSecondary }]}>{order.driver.mobile}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.callBtn, { backgroundColor: colors.primary }]}
                  onPress={() => handleCallDriver(order.driver?.mobile || '')}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="phone" size={18} color="#FFF" />
                </TouchableOpacity>
              </Card.Content>
            </Card>
          </Animated.View>
        ) : order.status !== 'cancelled' ? (
          <View style={[styles.noDriverCard, { backgroundColor: colors.surfaceVariant }]}>
            <MaterialCommunityIcons name="account-clock" size={24} color={colors.textSecondary} />
            <Text style={[styles.noDriverText, { color: colors.textSecondary }]}>
              Waiting for cargo hub assignment... Driver details will appear here.
            </Text>
          </View>
        ) : null}

        {/* Route Address Flow */}
        <Card style={[styles.addressCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content>
            <View style={styles.addressRow}>
              <View style={styles.addressIconCol}>
                <MaterialCommunityIcons name="circle-slice-8" size={18} color={colors.primary} />
                <View style={[styles.addressLine, { backgroundColor: colors.border }]} />
                <MaterialCommunityIcons name="map-marker" size={20} color={colors.error} />
              </View>

              <View style={styles.addressTextCol}>
                <View>
                  <Text style={[styles.addressTitle, { color: colors.textPrimary }]}>Pickup Point</Text>
                  <Text style={[styles.addressDesc, { color: colors.textSecondary }]}>
                    {order.pickupAddress.address}
                  </Text>
                  {order.senderName ? (
                    <Text style={[styles.contactSmall, { color: colors.textPlaceholder }]}>
                      Sender: {order.senderName} ({order.senderMobile})
                    </Text>
                  ) : null}
                </View>

                <View style={{ marginTop: 24 }}>
                  <Text style={[styles.addressTitle, { color: colors.textPrimary }]}>Destination Point</Text>
                  <Text style={[styles.addressDesc, { color: colors.textSecondary }]}>
                    {order.deliveryAddress.address}
                  </Text>
                  {order.receiverName ? (
                    <Text style={[styles.contactSmall, { color: colors.textPlaceholder }]}>
                      Receiver: {order.receiverName} ({order.receiverMobile})
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Modern Vertical Timeline */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Tracking Timeline</Text>

        <Card style={[styles.timelineCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content style={{ paddingVertical: 12 }}>
            {TIMELINE_STAGES.map((stage, idx) => {
              const { completed, active } = getStepState(idx);
              const isLast = idx === TIMELINE_STAGES.length - 1;

              return (
                <View key={stage.key} style={styles.timelineRow}>
                  {/* Vertical indicator column */}
                  <View style={styles.timelineIndicatorCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        {
                          borderColor: active || completed ? colors.primary : colors.outline,
                          backgroundColor: completed
                            ? colors.primary
                            : active
                            ? colors.surface
                            : isDark
                            ? '#0F172A'
                            : '#FAFAFA',
                        },
                      ]}
                    >
                      {completed && <MaterialCommunityIcons name="check" size={10} color="#FFF" />}
                      {active && <View style={[styles.activeCoreDot, { backgroundColor: colors.primary }]} />}
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.timelineBar,
                          {
                            backgroundColor: completed ? colors.primary : colors.outline,
                          },
                        ]}
                      />
                    )}
                  </View>

                  {/* Stage description column */}
                  <View style={styles.timelineDescCol}>
                    <Text
                      style={[
                        styles.timelineLabel,
                        {
                          color: active ? colors.primary : completed ? colors.textPrimary : colors.textSecondary,
                          fontWeight: active ? '800' : '600',
                        },
                      ]}
                    >
                      {stage.label}
                    </Text>
                    <Text style={[styles.timelineDesc, { color: colors.textPlaceholder }]}>
                      {stage.desc}
                    </Text>
                  </View>
                </View>
              );
            })}
          </Card.Content>
        </Card>

        {/* Invoice & Actions Row */}
        <View style={styles.actionRow}>
          <Button
            mode="contained"
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            icon="download"
            onPress={handleDownloadInvoice}
          >
            Invoice PDF
          </Button>

          <Button
            mode="outlined"
            style={[styles.actionBtn, { borderColor: colors.border }]}
            textColor={colors.textPrimary}
            icon="refresh"
            onPress={() => refetch()}
          >
            Refresh
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollBody: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  consignmentIdText: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  cardDivider: {
    height: 1,
    marginVertical: 14,
  },
  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridColumn: {
    flex: 1,
  },
  gridVal: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  driverCard: {
    borderRadius: 14,
    borderWidth: 1.2,
  },
  driverCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverName: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  driverPhone: {
    fontSize: 11,
    marginTop: 1,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDriverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  noDriverText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 18,
  },
  addressCard: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  addressRow: {
    flexDirection: 'row',
  },
  addressIconCol: {
    alignItems: 'center',
    paddingVertical: 4,
    marginRight: 14,
  },
  addressLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  addressTextCol: {
    flex: 1,
  },
  addressTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  addressDesc: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 18,
  },
  contactSmall: {
    fontSize: 11,
    marginTop: 3,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: -4,
  },
  timelineCard: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 56,
  },
  timelineIndicatorCol: {
    alignItems: 'center',
    marginRight: 16,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeCoreDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  timelineBar: {
    width: 2.2,
    flex: 1,
  },
  timelineDescCol: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineLabel: {
    fontSize: 13,
  },
  timelineDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
  },
});
