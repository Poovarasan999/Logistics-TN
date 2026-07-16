import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Divider, Button, Avatar } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Header from '../../components/common/Header';
import { useNotificationStore, NotificationItem } from '../../store/notificationStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    _id: 'n1',
    recipient: 'user',
    title: 'Payment Successful',
    message: 'Payment of ₹152.00 for consignment #CHN-9040 received successfully.',
    type: 'payment',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
  },
  {
    _id: 'n2',
    recipient: 'user',
    title: 'Shipment Delivered',
    message: 'Your parcel #CHN-9040 has been signed and delivered at Tech Park Jct.',
    type: 'delivered',
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45 mins ago
  },
  {
    _id: 'n3',
    recipient: 'user',
    title: 'Out For Delivery',
    message: 'Logistics courier is moving on final sector route for delivery.',
    type: 'transit',
    read: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
  },
  {
    _id: 'n4',
    recipient: 'user',
    title: 'Driver Assigned',
    message: 'Logistics carrier Selvam (+91 98402 34455) has been allocated to your booking.',
    type: 'driver',
    read: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4 hours ago
  },
  {
    _id: 'n5',
    recipient: 'user',
    title: 'Booking Created',
    message: 'Booking request for Office Supplies from Chennai Port terminal registered.',
    type: 'booking',
    read: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(), // 5 hours ago
  },
];

export default function NotificationListScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();

  const { notifications, setNotifications, markAsRead, clearAll } = useNotificationStore();

  // Populate mock data for rich UX if empty
  useEffect(() => {
    if (notifications.length === 0) {
      setNotifications(MOCK_NOTIFICATIONS);
    }
  }, []);

  const getNotifIcon = (type: string) => {
    switch (type) {
      case 'booking':
        return { name: 'plus-box', color: colors.warning, bg: 'rgba(237, 108, 2, 0.08)' };
      case 'driver':
        return { name: 'account-check', color: colors.secondary, bg: 'rgba(0, 137, 123, 0.08)' };
      case 'transit':
        return { name: 'truck-fast', color: colors.primary, bg: 'rgba(21, 101, 192, 0.08)' };
      case 'delivered':
        return { name: 'check-circle', color: colors.success, bg: 'rgba(46, 125, 50, 0.08)' };
      case 'payment':
        return { name: 'cash-check', color: colors.success, bg: 'rgba(46, 125, 50, 0.08)' };
      default:
        return { name: 'bell-outline', color: colors.textSecondary, bg: colors.surfaceVariant };
    }
  };

  const renderItem = ({ item, index }: { item: NotificationItem; index: number }) => {
    const iconDetails = getNotifIcon(item.type);
    const timeStr = new Date(item.createdAt).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
        <TouchableOpacity
          style={[
            styles.notifCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          onPress={() => markAsRead(item._id)}
          activeOpacity={0.8}
        >
          {/* Left Icon Badge */}
          <View style={[styles.iconBg, { backgroundColor: iconDetails.bg }]}>
            <MaterialCommunityIcons name={iconDetails.name as any} size={22} color={iconDetails.color} />
          </View>

          {/* Details */}
          <View style={{ flex: 1 }}>
            <View style={styles.cardHeader}>
              <Text
                style={[
                  styles.notifTitle,
                  {
                    color: colors.textPrimary,
                    fontWeight: item.read ? '600' : '800',
                  },
                ]}
              >
                {item.title}
              </Text>
              <Text style={[styles.timeText, { color: colors.textPlaceholder }]}>{timeStr}</Text>
            </View>
            <Text style={[styles.notifMessage, { color: colors.textSecondary }]} numberOfLines={3}>
              {item.message}
            </Text>
          </View>

          {/* Unread Indicator */}
          {!item.read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
        </TouchableOpacity>
        <Divider style={{ opacity: 0.5 }} />
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Notifications" />
      
      <View style={[styles.headerActionsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.alertsCountText, { color: colors.textSecondary }]}>
          {notifications.length} Alerts
        </Text>
        <Button compact textColor={colors.primary} labelStyle={{ fontWeight: 'bold' }} onPress={clearAll}>
          Clear All
        </Button>
      </View>

      <FlatList
        data={notifications}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="bell-off-outline" size={48} color={colors.textPlaceholder} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Alerts Yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Notifications regarding transit checkpoints, bookings, and payments will appear here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 40,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    position: 'relative',
  },
  iconBg: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  notifTitle: {
    fontSize: 14,
  },
  timeText: {
    fontSize: 10,
    fontWeight: '500',
  },
  notifMessage: {
    fontSize: 12,
    lineHeight: 17,
  },
  unreadDot: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    textAlign: 'center',
    gap: 12,
    marginTop: 80,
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
  headerActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  alertsCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
