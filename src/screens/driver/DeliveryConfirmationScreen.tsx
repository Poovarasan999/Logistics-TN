import React, { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  PanResponder,
  GestureResponderEvent,
} from 'react-native';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useOrderStore } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient, API_BASE_URL } from '../../api/client';
import io from 'socket.io-client';

export default function DeliveryConfirmationScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { activeOrder, updateOrderStatusInList } = useOrderStore();
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Simplified canvas signature capture array
  const [lines, setLines] = useState<Array<{ x: number; y: number }>>([]);

  const handleCanvasTouch = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    setLines((prev) => [...prev, { x: locationX, y: locationY }]);
    setHasSignature(true);
  };

  const handleClearSignature = () => {
    setLines([]);
    setHasSignature(false);
  };

  const handleConfirmDelivery = async () => {
    if (!activeOrder) return;
    if (!hasSignature) {
      Alert.alert('Missing Signature', 'Please ask the customer to sign on the pad below to complete verification.');
      return;
    }

    setIsSubmitting(true);
    try {
      const mockSignatureBase64 = 'data:image/png;base64,mockSignatureData_12345';
      const mockPhotoUrl = 'https://res.cloudinary.com/demo/image/upload/v12345678/mock_delivery_proof.jpg';

      const response = await apiClient.patch('/orders/status', {
        orderId: activeOrder._id,
        status: 'delivered',
        proofImage: mockPhotoUrl,
        proofSignature: mockSignatureBase64,
        remarks,
      });

      if (response.data && response.data.success) {
        updateOrderStatusInList(activeOrder._id, 'delivered');

        // Broadcast to customer and admin socket rooms
        const socket = io(API_BASE_URL);
        socket.emit('order_status_changed', {
          orderId: activeOrder._id,
          status: 'delivered',
          title: 'Shipment Delivered',
          description: `Your cargo has been delivered successfully. Signee: ${remarks || 'Recipient'}.`,
        });
        socket.disconnect();

        Alert.alert(
          'Delivery Completed',
          'The shipment proof has been registered and verified successfully.',
          [{ text: 'OK', onPress: () => navigation.navigate('DriverDashboardTab') }]
        );
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit delivery proof.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Proof of Delivery" showBack onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {/* Photo Proof Simulation Card */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Camera Proof Photo</Text>
          <View style={[styles.photoBox, { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
            <Text style={{ fontSize: 24, marginBottom: 8 }}>📸</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Delivery Photo Captured (Simulated)</Text>
          </View>
        </Card>

        {/* Custom Signature Pad Card */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Recipient Signature</Text>
            <TouchableOpacity onPress={handleClearSignature}>
              <Text style={{ color: colors.error, fontSize: 12, fontWeight: 'bold' }}>CLEAR</Text>
            </TouchableOpacity>
          </View>

          {/* Simple Touch Signature Surface */}
          <View
            style={[styles.canvas, { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}
            onTouchMove={handleCanvasTouch}
            onTouchStart={handleCanvasTouch}
          >
            {lines.length === 0 ? (
              <View style={styles.canvasPlaceholder}>
                <Text style={{ color: colors.textPlaceholder, fontSize: 12 }}>Draw signature here with your finger</Text>
              </View>
            ) : (
              // Simple dot representations of signature path
              lines.map((p, i) => (
                <View
                  key={i}
                  style={[styles.canvasDot, { top: p.y, left: p.x, backgroundColor: colors.textPrimary }]}
                />
              ))
            )}
          </View>
        </Card>

        {/* Remarks Input */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Receiver Remarks / Signee Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="e.g. John (Security Guard), Left at reception desk"
            placeholderTextColor={colors.textPlaceholder}
            value={remarks}
            onChangeText={setRemarks}
          />
        </Card>

        <TouchableOpacity
          style={[styles.confirmBtn, { backgroundColor: colors.success }]}
          onPress={handleConfirmDelivery}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          {isSubmitting ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.confirmText}>Submit Delivery Proof</Text>}
        </TouchableOpacity>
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
  card: {
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  photoBox: {
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  canvas: {
    height: 160,
    borderRadius: 12,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  canvasPlaceholder: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasDot: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  input: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    marginTop: 8,
  },
  confirmBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  confirmText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
