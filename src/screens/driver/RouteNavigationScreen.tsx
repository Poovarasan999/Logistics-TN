import React, { useState, useEffect, useRef } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
  TextInput,
} from 'react-native';
import Svg, { Path, Circle, G, Line, Rect } from 'react-native-svg';
import io from 'socket.io-client';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useOrderStore, OrderDetail } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { themeColors } from '../../theme/colors';
import { apiClient, API_BASE_URL } from '../../api/client';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const { width } = Dimensions.get('window');

// Custom Barcode SVG component that renders horizontal bars deterministically based on consignment value
const BarcodeSticker = ({ value, colors }: { value: string; colors: any }) => {
  const cleanVal = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const lines = [];
  let currentX = 10;
  
  for (let i = 0; i < 28; i++) {
    const charCode = cleanVal.charCodeAt(i % cleanVal.length) || 65;
    const barWidth = (charCode % 3) + 1; // 1 to 3 units wide
    const gapWidth = ((charCode + i) % 2) + 1.5; // 1.5 to 2.5 unit gaps
    
    lines.push(
      <Rect
        key={i}
        x={currentX}
        y={10}
        width={barWidth}
        height={45}
        fill={colors.textPrimary}
      />
    );
    currentX += barWidth + gapWidth;
  }

  return (
    <View style={[styles.barcodeWrapper, { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
      <Text style={[styles.barcodeHeader, { color: colors.textSecondary }]}>LOGISTICS TN EXPRESS LABEL</Text>
      <Svg width={currentX + 10} height={60} style={{ alignSelf: 'center' }}>
        {lines}
      </Svg>
      <Text style={[styles.barcodeText, { color: colors.textPrimary }]}>*{value.toUpperCase()}*</Text>
    </View>
  );
};

export default function RouteNavigationScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { activeOrder, updateOrderStatusInList } = useOrderStore();
  const { user } = useAuthStore();
  const socketRef = useRef<any>(null);

  // Status transitions
  const [driverState, setDriverState] = useState<'assigned' | 'arrived' | 'picked_up' | 'transit'>('assigned');
  const [actualWeight, setActualWeight] = useState(1.0);
  const [progress, setProgress] = useState(0);
  const [isDriving, setIsDriving] = useState(false);
  const [speed, setSpeed] = useState(0);

  const mapWidth = width - 32;
  const mapHeight = 180;

  const pickupNode = { x: 50, y: 130 };
  const deliveryNode = { x: mapWidth - 50, y: 40 };

  useEffect(() => {
    if (!activeOrder) return;
    
    // Connect socket
    socketRef.current = io(API_BASE_URL);
    socketRef.current.on('connect', () => {
      socketRef.current.emit('join_order', activeOrder._id);
    });

    // Synchronize initial state with active order status
    if (activeOrder.status === 'picked_up') {
      setDriverState('picked_up');
    } else if (activeOrder.status === 'in_transit') {
      setDriverState('transit');
      setIsDriving(true);
    } else if (activeOrder.status === 'delivered') {
      setDriverState('transit');
      setProgress(1.0);
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave_order', activeOrder._id);
        socketRef.current.disconnect();
      }
    };
  }, [activeOrder]);

  // GPS Simulation engine loop
  useEffect(() => {
    let timer: any;
    if (isDriving && activeOrder) {
      timer = setInterval(() => {
        setProgress((prev) => {
          const nextProgress = prev + 0.08;
          
          const x = pickupNode.x + (deliveryNode.x - pickupNode.x) * Math.min(nextProgress, 1.0);
          const y = pickupNode.y + (deliveryNode.y - pickupNode.y) * Math.min(nextProgress, 1.0);
          const currentSpeed = 45 + Math.round(Math.random() * 15);

          setSpeed(currentSpeed);

          if (socketRef.current) {
            socketRef.current.emit('update_location', {
              orderId: activeOrder._id,
              driverId: user?._id,
              lat: x,
              lng: y,
              progress: Math.min(nextProgress, 1.0),
              speed: currentSpeed,
              bearing: 45,
            });
          }

          if (nextProgress >= 1.0) {
            clearInterval(timer);
            setIsDriving(false);
            setSpeed(0);
            Alert.alert('Arrived at Destination', 'You have arrived at the delivery point. Collect client confirmation.');
            return 1.0;
          }
          return nextProgress;
        });
      }, 2000);
    }
    return () => clearInterval(timer);
  }, [isDriving, activeOrder]);

  const handleMarkArrived = () => {
    setDriverState('arrived');
  };

  const handleConfirmPickup = async () => {
    if (!activeOrder) return;
    try {
      // Patch order weight & status
      const response = await apiClient.patch('/orders/status', {
        orderId: activeOrder._id,
        status: 'picked_up',
        weight: actualWeight, // Updates database with driver measured weight
      });

      if (response.data && response.data.success) {
        updateOrderStatusInList(activeOrder._id, 'picked_up');
        setDriverState('picked_up');
        
        // Notify customer via sockets
        if (socketRef.current) {
          socketRef.current.emit('order_status_changed', {
            orderId: activeOrder._id,
            status: 'picked_up',
            title: 'Parcel Picked Up',
            description: `Driver verified parcel weight: ${actualWeight} kg. Barcode generated.`,
          });
        }
        Alert.alert('Pickup Confirmed', 'Parcel weight has been verified and registered. Please stick the barcode label.');
      }
    } catch (err: any) {
      console.warn('Backend server connection failed. Updating pickup status locally.', err);
      // Update locally in store & state
      updateOrderStatusInList(activeOrder._id, 'picked_up');
      
      const updatedOrder = { ...activeOrder, status: 'picked_up' as const, weight: actualWeight };
      useOrderStore.getState().setActiveOrder(updatedOrder);

      setDriverState('picked_up');
      
      Alert.alert(
        'Offline Test Mode',
        `Backend server offline. Confirmed pickup locally with weight: ${actualWeight} kg.`,
        [{ text: 'Proceed' }]
      );
    }
  };

  const handleStartTransit = async () => {
    if (!activeOrder) return;
    try {
      const response = await apiClient.patch('/orders/status', {
        orderId: activeOrder._id,
        status: 'in_transit',
      });

      if (response.data && response.data.success) {
        updateOrderStatusInList(activeOrder._id, 'in_transit');
        setDriverState('transit');
        setIsDriving(true);
        
        if (socketRef.current) {
          socketRef.current.emit('order_status_changed', {
            orderId: activeOrder._id,
            status: 'in_transit',
            title: 'Shipment In Transit',
            description: 'Your courier is on its way to the delivery terminal.',
          });
        }
        Alert.alert('Transit Active', 'Delivery route simulation started. Sharing live location telemetry.');
      }
    } catch (err: any) {
      console.warn('Backend server connection failed. Updating transit status locally.', err);
      updateOrderStatusInList(activeOrder._id, 'in_transit');
      
      const updatedOrder = { ...activeOrder, status: 'in_transit' as const };
      useOrderStore.getState().setActiveOrder(updatedOrder);

      setDriverState('transit');
      setIsDriving(true);
      
      Alert.alert(
        'Offline Test Mode',
        'Backend server offline. Started delivery route simulation locally.',
        [{ text: 'Proceed' }]
      );
    }
  };

  const handleCompleteDelivery = () => {
    navigation.navigate('DeliveryConfirmation');
  };

  const adjustWeight = (amount: number) => {
    setActualWeight((prev) => Math.max(0.5, Math.round((prev + amount) * 10) / 10));
  };

  if (!activeOrder) return null;

  // Custom LTN Consignment Code based on database ID
  const consignmentCode = `LTN${activeOrder._id.slice(-8).toUpperCase()}`;

  // Current driver coordinate tracking values
  const currentX = pickupNode.x + (deliveryNode.x - pickupNode.x) * progress;
  const currentY = pickupNode.y + (deliveryNode.y - pickupNode.y) * progress;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Delivery Navigation" showBack onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Step-by-Step State Indicators for Driver */}
        <View style={[styles.stepIndicatorContainer, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={[styles.indicatorText, { color: colors.primary }]}>
            {driverState === 'assigned' && '📍 Head to Pickup Location'}
            {driverState === 'arrived' && '⚖️ Measure & Confirm Parcel'}
            {driverState === 'picked_up' && '🏷️ Paste Barcode Sticker & Go'}
            {driverState === 'transit' && (isDriving ? '🚚 Driving to Dropoff...' : '🏁 Arrived at Destination')}
          </Text>
        </View>

        {/* Dynamic Route Map */}
        <View style={[styles.mapContainer, { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
          <Svg width={mapWidth} height={mapHeight}>
            <Path
              d={`M ${pickupNode.x} ${pickupNode.y} Q ${(pickupNode.x + deliveryNode.x)/2} ${(pickupNode.y + deliveryNode.y)/2 - 30} ${deliveryNode.x} ${deliveryNode.y}`}
              fill="none"
              stroke={colors.primary}
              strokeWidth="4"
            />
            {/* Pickup Node */}
            <Circle cx={pickupNode.x} cy={pickupNode.y} r="8" fill={colors.secondary} />
            {/* Dropoff Node */}
            <Circle cx={deliveryNode.x} cy={deliveryNode.y} r="8" fill={colors.success} />
            {/* Driver position */}
            {driverState === 'transit' && (
              <G x={currentX} y={currentY}>
                <Circle cx="0" cy="0" r="12" fill={colors.primary} opacity="0.3" />
                <Circle cx="0" cy="0" r="6" fill={colors.primary} />
              </G>
            )}
          </Svg>
          
          <Text style={[styles.mapOverlayLabel, { top: pickupNode.y + 12, left: pickupNode.x - 20, color: colors.textPrimary }]}>Pickup</Text>
          <Text style={[styles.mapOverlayLabel, { top: deliveryNode.y - 18, left: deliveryNode.x - 30, color: colors.textPrimary }]}>Dropoff</Text>

          {isDriving && (
            <View style={[styles.speedOverlay, { backgroundColor: colors.surface }]}>
              <Text style={{ color: colors.primary, fontSize: 10, fontWeight: 'bold' }}>SPEED: {speed} km/h</Text>
            </View>
          )}
        </View>

        {/* Cargo Summary details */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{activeOrder.packageName}</Text>
          <Text style={[styles.detail, { color: colors.textSecondary, marginTop: 4 }]}>
            Category: {activeOrder.packageType} | Registered Weight: {activeOrder.weight} kg
          </Text>
          
          <View style={[styles.addressItem, { borderTopColor: colors.border }]}>
            <Text style={[styles.addressText, { color: colors.textPrimary }]}><Text style={{ fontWeight: 'bold' }}>Pickup:</Text></Text>
            <Text style={[styles.addressVal, { color: colors.textSecondary }]}>{activeOrder.pickupAddress.address}</Text>
          </View>

          <View style={styles.addressItem}>
            <Text style={[styles.addressText, { color: colors.textPrimary }]}><Text style={{ fontWeight: 'bold' }}>Dropoff:</Text></Text>
            <Text style={[styles.addressVal, { color: colors.textSecondary }]}>{activeOrder.deliveryAddress.address}</Text>
          </View>
        </Card>

        {/* DIVERGENT DRIVER COMMAND WORKFLOW INTERFACES */}
        <View style={styles.buttonContainer}>
          
          {/* STATE 1: ASSIGNED (Travel to pickup) */}
          {driverState === 'assigned' && activeOrder.status === 'driver_assigned' && (
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={handleMarkArrived}>
              <MaterialCommunityIcons name="map-marker-check" size={20} color="#FFF" style={{ marginRight: 6 }} />
              <Text style={styles.btnText}>Arrived at Pickup</Text>
            </TouchableOpacity>
          )}

          {/* STATE 2: ARRIVED (Measure Weight) */}
          {driverState === 'arrived' && (
            <Card style={[styles.actionCard, { borderColor: colors.primary }]}>
              <Text style={[styles.actionCardTitle, { color: colors.textPrimary }]}>Verify Package & Scale Weight</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 16 }}>
                Measure cargo weight on the scale and enter value below:
              </Text>
              
              {/* Tactile Adjuster buttons */}
              <View style={styles.weightAdjusterRow}>
                <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: colors.primaryContainer }]} onPress={() => adjustWeight(-5.0)}>
                  <Text style={[styles.adjustText, { color: colors.primary }]}>-5</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: colors.primaryContainer }]} onPress={() => adjustWeight(-1.0)}>
                  <Text style={[styles.adjustText, { color: colors.primary }]}>-1</Text>
                </TouchableOpacity>
                
                <View style={[styles.weightInputWrapper, { borderColor: colors.border }]}>
                  <Text style={[styles.weightNumber, { color: colors.textPrimary }]}>{actualWeight.toFixed(1)}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginLeft: 4 }}>KG</Text>
                </View>

                <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: colors.primaryContainer }]} onPress={() => adjustWeight(1.0)}>
                  <Text style={[styles.adjustText, { color: colors.primary }]}>+1</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.adjustBtn, { backgroundColor: colors.primaryContainer }]} onPress={() => adjustWeight(5.0)}>
                  <Text style={[styles.adjustText, { color: colors.primary }]}>+5</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success, marginTop: 20 }]} onPress={handleConfirmPickup}>
                <MaterialCommunityIcons name="scale" size={20} color="#FFF" style={{ marginRight: 6 }} />
                <Text style={styles.btnText}>Confirm Pickup & Generate Barcode</Text>
              </TouchableOpacity>
            </Card>
          )}

          {/* STATE 3: PICKED UP (Paste Barcode & Start Route) */}
          {driverState === 'picked_up' && (
            <Card style={styles.actionCard}>
              <Text style={[styles.actionCardTitle, { color: colors.textPrimary, textAlign: 'center' }]}>Consignment Barcode Sticker</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginBottom: 14 }}>
                Stick this barcode label onto the parcel package.
              </Text>
              
              {/* Barcode representation */}
              <BarcodeSticker value={consignmentCode} colors={colors} />

              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary, marginTop: 18 }]} onPress={handleStartTransit}>
                <MaterialCommunityIcons name="play-circle" size={20} color="#FFF" style={{ marginRight: 6 }} />
                <Text style={styles.btnText}>Start Delivery Route</Text>
              </TouchableOpacity>
            </Card>
          )}

          {/* STATE 4: TRANSIT SIMULATION */}
          {driverState === 'transit' && (
            <View>
              {isDriving ? (
                <View style={[styles.drivingStatusIndicator, { backgroundColor: colors.surfaceVariant }]}>
                  <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 13 }}>🚚 SIMULATING COURIER TRANSIT...</Text>
                </View>
              ) : (
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={handleCompleteDelivery}>
                  <MaterialCommunityIcons name="signature" size={20} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={styles.btnText}>Collect Delivery Signature</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {activeOrder.status === 'delivered' && (
            <View style={[styles.completedBanner, { backgroundColor: `${colors.success}20` }]}>
              <Text style={{ color: colors.success, fontWeight: 'bold', fontSize: 13 }}>✓ SHIPMENT DELIVERED & COMPLETED</Text>
            </View>
          )}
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
    padding: 16,
    gap: 16,
  },
  stepIndicatorContainer: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorText: {
    fontSize: 13,
    fontWeight: '800',
  },
  mapContainer: {
    height: 180,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapOverlayLabel: {
    position: 'absolute',
    fontSize: 9,
    fontWeight: 'bold',
  },
  speedOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    elevation: 2,
  },
  card: {
    padding: 16,
  },
  title: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  detail: {
    fontSize: 11,
  },
  addressItem: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  addressText: {
    fontSize: 11,
  },
  addressVal: {
    fontSize: 12,
    marginTop: 2,
  },
  buttonContainer: {
    marginVertical: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  drivingStatusIndicator: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedBanner: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  actionCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  weightAdjusterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  adjustBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjustText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  weightInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    height: 42,
    width: 80,
  },
  weightNumber: {
    fontSize: 18,
    fontWeight: '900',
  },
  barcodeWrapper: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  barcodeHeader: {
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  barcodeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
});
