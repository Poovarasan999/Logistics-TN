// Verified clean file without duplicate ScrollView declaration
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Button, Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useOrderStore } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

const { width } = Dimensions.get('window');

export default function BookingSuccessScreen({ route, navigation }: any) {
  const { order } = route.params || { order: null };
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();
  const setActiveOrder = useOrderStore((state) => state.setActiveOrder);

  // Animations
  const iconScale = useSharedValue(0.3);
  const iconOpacity = useSharedValue(0);
  const cardTranslateY = useSharedValue(40);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    iconScale.value = withSpring(1, { damping: 10, stiffness: 80 });
    iconOpacity.value = withTiming(1, { duration: 600 });
    cardTranslateY.value = withDelay(300, withSpring(0, { damping: 15 }));
    cardOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
  }, []);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardTranslateY.value }],
  }));

  if (!order) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.textPrimary }}>Error loading booking details.</Text>
        <Button onPress={() => navigation.navigate('CustomerHome')}>Go Home</Button>
      </View>
    );
  }

  // Calculate estimated delivery date: 3 days from order creation
  const estDate = new Date(order.createdAt);
  estDate.setDate(estDate.getDate() + 3);
  const formattedEstDate = estDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleTrack = () => {
    setActiveOrder(order);
    navigation.replace('Tracking');
  };

  const handleDownloadReceipt = () => {
    Alert.alert(
      'Receipt Downloaded',
      'The booking invoice PDF receipt has been successfully saved to your downloads folder.',
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      <ScrollView contentContainerStyle={[styles.scrollContainer, { paddingTop: Math.max(insets?.top || 0, 20) + 40 }]} showsVerticalScrollIndicator={false}>
        {/* Animated Checkbox Badge */}
        <Animated.View style={[styles.animationHeader, iconAnimatedStyle]}>
          <View style={[styles.successCircle, { backgroundColor: colors.success }]}>
            <MaterialCommunityIcons name="check" size={54} color="#FFF" />
          </View>
          <Text style={[styles.successTitle, { color: colors.textPrimary }]}>Booking Successful</Text>
          <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
            Your parcel is registered in the Logistics TN courier network.
          </Text>
        </Animated.View>

        {/* Booking Details Card */}
        <Animated.View style={[styles.cardWrapper, cardAnimatedStyle]}>
          <Card style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
            <Card.Content style={styles.cardContent}>
              {/* Consignment Number */}
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>CONSIGNMENT NUMBER</Text>
                <Text style={[styles.detailVal, { color: colors.textPrimary, fontWeight: '800', fontSize: 16 }]}>
                  LTN{order._id.slice(-8).toUpperCase()}
                </Text>
              </View>

              <Divider style={[styles.divider, { backgroundColor: colors.border }]} />

              {/* Total Amount */}
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.textPlaceholder }]}>TOTAL AMOUNT</Text>
                <Text style={[styles.detailVal, { color: colors.primary, fontWeight: '800', fontSize: 18 }]}>
                  ₹{order.price}
                </Text>
              </View>

              <Divider style={[styles.divider, { backgroundColor: colors.border }]} />

              {/* Estimated Delivery Date */}
              <View style={styles.estDeliveryContainer}>
                <MaterialCommunityIcons name="clock-fast" size={24} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.estLabel, { color: colors.textSecondary }]}>Estimated Delivery Date</Text>
                  <Text style={[styles.estDate, { color: colors.textPrimary, fontWeight: '700', fontSize: 14 }]}>
                    {formattedEstDate}
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        </Animated.View>

        {/* Control Action Buttons */}
        <View style={styles.btnStack}>
          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: colors.primary }]}
            onPress={handleTrack}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="crosshairs-gps" size={20} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.btnPrimaryText}>Track Shipment</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnSecondary, { borderColor: colors.border }]}
            onPress={() => navigation.replace('CreateShipment')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="plus-box-outline" size={18} color={colors.textPrimary} style={{ marginRight: 6 }} />
            <Text style={[styles.btnSecondaryText, { color: colors.textPrimary }]}>Book Another Shipment</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.textBtn}
            onPress={() => navigation.replace('CustomerHome')}
            activeOpacity={0.7}
          >
            <Text style={[styles.textBtnText, { color: colors.primary }]}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    flexGrow: 1,
  },
  animationHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },
  successCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  cardWrapper: {
    width: '100%',
    marginBottom: 32,
  },
  detailsCard: {
    borderRadius: 18,
    borderWidth: 1.2,
    width: '100%',
  },
  cardContent: {
    paddingVertical: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1.2,
    opacity: 0.7,
  },
  estDeliveryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  estLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  estDate: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  btnStack: {
    width: '100%',
    gap: 12,
  },
  btnPrimary: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  btnPrimaryText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  btnSecondary: {
    flexDirection: 'row',
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  btnSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  textBtn: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  textBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
