import React, { useState } from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useOrderStore } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function PaymentScreen({ route, navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { addOrder } = useOrderStore();
  const { orderPayload } = route.params;

  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi' | 'card'>('cod');
  const [isProcessing, setIsProcessing] = useState(false);
  const [invoiceDetails, setInvoiceDetails] = useState<any | null>(null);

  const handleConfirmBooking = async () => {
    setIsProcessing(true);
    try {
      const response = await apiClient.post('/orders', {
        ...orderPayload,
        paymentMethod,
      });

      if (response.data && response.data.success) {
        const newOrder = response.data.data;
        addOrder(newOrder);

        // Generate invoice details mock payload matching database Payment collection
        const mockInvoice = {
          transactionId: `TXN-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
          invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          amount: orderPayload.price,
          status: paymentMethod === 'cod' ? 'pending' : 'paid',
          method: paymentMethod,
        };
        setInvoiceDetails(mockInvoice);

        Alert.alert('Booking Confirmed', 'Your Logistics TN shipment has been successfully scheduled!');
      } else {
        Alert.alert('Error', response.data.message || 'Failed to place booking.');
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Booking Failed', error.response?.data?.message || 'Server error occurred.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadInvoice = () => {
    if (!invoiceDetails) return;
    Alert.alert(
      'Invoice Downloaded',
      `Invoice ${invoiceDetails.invoiceNumber} has been saved to your downloads directory.`
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Payment Gate" showBack onBackPress={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {!invoiceDetails ? (
          <Card style={styles.card}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Choose Payment Mode</Text>
            
            {/* Cash on Delivery */}
            <TouchableOpacity
              style={[
                styles.methodItem,
                { borderColor: colors.border, backgroundColor: paymentMethod === 'cod' ? colors.primaryContainer : 'transparent' },
              ]}
              onPress={() => setPaymentMethod('cod')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="cash-multiple" size={24} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.methodTitle, { color: colors.textPrimary }]}>Cash On Delivery (COD)</Text>
                <Text style={[styles.methodSub, { color: colors.textSecondary }]}>Pay courier driver in cash at delivery point</Text>
              </View>
            </TouchableOpacity>

            {/* UPI */}
            <TouchableOpacity
              style={[
                styles.methodItem,
                { borderColor: colors.border, backgroundColor: paymentMethod === 'upi' ? colors.primaryContainer : 'transparent' },
              ]}
              onPress={() => setPaymentMethod('upi')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="qrcode-scan" size={24} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.methodTitle, { color: colors.textPrimary }]}>UPI Gateway</Text>
                <Text style={[styles.methodSub, { color: colors.textSecondary }]}>Pay instantly using PhonePe, GPay, Paytm</Text>
              </View>
            </TouchableOpacity>

            {/* Credit/Debit Card */}
            <TouchableOpacity
              style={[
                styles.methodItem,
                { borderColor: colors.border, backgroundColor: paymentMethod === 'card' ? colors.primaryContainer : 'transparent' },
              ]}
              onPress={() => setPaymentMethod('card')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="credit-card-outline" size={24} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.methodTitle, { color: colors.textPrimary }]}>Credit / Debit Cards</Text>
                <Text style={[styles.methodSub, { color: colors.textSecondary }]}>Visa, MasterCard, RuPay, Amex</Text>
              </View>
            </TouchableOpacity>

            {/* Price review */}
            <View style={[styles.totalBox, { borderTopColor: colors.border }]}>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Grand Total:</Text>
              <Text style={[styles.totalAmount, { color: colors.primary }]}>₹{orderPayload.price.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPress={handleConfirmBooking}
              disabled={isProcessing}
              activeOpacity={0.8}
            >
              {isProcessing ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.btnText}>Authorize Booking</Text>}
            </TouchableOpacity>
          </Card>
        ) : (
          /* Receipt Screen */
          <Card style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <MaterialCommunityIcons name="check-circle" size={24} color={colors.success} />
              <Text style={[styles.successHeader, { color: colors.success, marginLeft: 8 }]}>PAYMENT SUCCESSFUL</Text>
            </View>
            <Text style={[styles.subtitle, { color: colors.textSecondary, textAlign: 'center', marginBottom: 20 }]}>
              Thank you! Your transaction reference details:
            </Text>

            <View style={[styles.invoiceDetailBox, { backgroundColor: colors.surfaceVariant }]}>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.textSecondary }]}>Invoice Number:</Text>
                <Text style={[styles.detailVal, { color: colors.textPrimary }]}>{invoiceDetails.invoiceNumber}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.textSecondary }]}>Transaction Ref ID:</Text>
                <Text style={[styles.detailVal, { color: colors.textPrimary }]}>{invoiceDetails.transactionId}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.textSecondary }]}>Charged Amount:</Text>
                <Text style={[styles.detailVal, { color: colors.primary, fontWeight: 'bold' }]}>₹{invoiceDetails.amount.toFixed(2)}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: colors.textSecondary }]}>Status:</Text>
                <Text style={[styles.detailVal, { color: invoiceDetails.status === 'paid' ? colors.success : colors.warning }]}>
                  {invoiceDetails.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary, flexDirection: 'row' }]} onPress={handleDownloadInvoice}>
              <MaterialCommunityIcons name="download" size={18} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.btnText}>Save PDF Invoice</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.surfaceVariant, marginTop: 12 }]}
              onPress={() => navigation.navigate('CustomerHome')}
            >
              <Text style={{ color: colors.textPrimary, fontWeight: 'bold' }}>Back to Dashboard</Text>
            </TouchableOpacity>
          </Card>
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
  card: {
    padding: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 12,
  },
  methodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  methodIcon: {
    fontSize: 24,
  },
  methodTitle: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  methodSub: {
    fontSize: 10,
    marginTop: 2,
  },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 16,
    marginVertical: 16,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  btn: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  successHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  invoiceDetailBox: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  detailKey: {
    fontSize: 12,
  },
  detailVal: {
    fontSize: 12,
    fontWeight: 'bold',
  },
});
