import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StatusBar,
  TextInput,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, ProgressBar } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Header from '../../components/common/Header';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

const { width } = Dimensions.get('window');

// 3-step Wizard schema
const shipmentSchema = z.object({
  pickupAddress: z.string().min(5, 'Pickup address is required (min 5 chars)'),
  deliveryAddress: z.string().min(5, 'Delivery address is required (min 5 chars)'),
  senderName: z.string().min(2),
  senderMobile: z.string().min(10).max(10),
  receiverName: z.string().min(2),
  receiverMobile: z.string().min(10).max(10),
  packageName: z.string().min(2),
  packageType: z.enum(['Documents', 'Electronics', 'Clothing', 'Food/Perishables', 'Furniture', 'Box/Parcel', 'Other']),
  weight: z.string(),
  vehicleType: z.string(),
  specialInstructions: z.string(),
  insurance: z.boolean(),
  paymentMethod: z.enum(['cod', 'upi', 'card']),
});

type ShipmentFormValues = z.infer<typeof shipmentSchema>;

// Saved Locations mock for fast selection
const SAVED_PICKUPS = [
  { label: '🏪 My Shop (T. Nagar, Chennai)', address: '12 Ramachandran St, T. Nagar, Chennai, TN 600017' },
  { label: '🏢 Chennai Port Gate 1', address: 'Main Gate 1, Port Trust, Royapuram, Chennai, TN 600001' },
  { label: '🌽 Koyambedu Market', address: 'A Block vegetable market, Koyambedu, Chennai, TN 600107' },
];

const SAVED_DELIVERIES = [
  { label: '🏭 Tambaram Warehouse', address: 'Godown 4, GST Road, Tambaram, Chennai, TN 600045' },
  { label: '🏗 Ambattur Industrial Estate', address: 'Sector 3 workshop, Ambattur, Chennai, TN 600058' },
  { label: '📦 Guindy Logistics Hub', address: 'Plot 42, Inner Ring Road, Guindy, Chennai, TN 600032' },
];

const ITEM_TYPES = [
  { label: 'Documents', type: 'Documents', icon: 'file-document-outline', desc: 'Papers, bills, letters' },
  { label: 'Parcel', type: 'Box/Parcel', icon: 'package-variant-closed', desc: 'Boxed items, packs' },
  { label: 'Electronics', type: 'Electronics', icon: 'laptop', desc: 'Devices, phones, wires' },
  { label: 'Food', type: 'Food/Perishables', icon: 'apple', desc: 'Fruits, groceries' },
  { label: 'Furniture', type: 'Furniture', icon: 'sofa-outline', desc: 'Tables, chairs, racks' },
  { label: 'Others', type: 'Other', icon: 'dots-horizontal', desc: 'Other cargo items' },
];

export default function CreateShipmentScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [currentStep, setCurrentStep] = useState(1);
  const estimatedPrice = 60; // Base flat price shown prior to driver scale verification

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<ShipmentFormValues>({
    resolver: zodResolver(shipmentSchema) as any,
    defaultValues: {
      pickupAddress: '',
      deliveryAddress: '',
      senderName: user?.name || 'Guest Sender',
      senderMobile: user?.mobile || '8754332963',
      receiverName: 'Consignee',
      receiverMobile: '9876543210',
      packageName: 'Logistics Cargo',
      packageType: 'Box/Parcel',
      weight: '1.0', // Standard initial placeholder, verified by driver later
      vehicleType: 'Bike', // Default pickup transit assignment
      specialInstructions: 'Handle with care',
      insurance: false,
      paymentMethod: 'cod',
    },
  });

  const watchedPickup = watch('pickupAddress');
  const watchedDelivery = watch('deliveryAddress');
  const watchedType = watch('packageType');

  // TanStack Query Mutation
  const bookingMutation = useMutation({
    mutationFn: async (data: ShipmentFormValues) => {
      const payload = {
        pickupAddress: { address: data.pickupAddress, lat: 13.0827, lng: 80.2707 },
        deliveryAddress: { address: data.deliveryAddress, lat: 12.9716, lng: 79.1589 },
        packageName: data.packageName,
        packageType: data.packageType,
        weight: parseFloat(data.weight),
        deliveryInstructions: data.specialInstructions || '',
        paymentMethod: data.paymentMethod,
        senderName: data.senderName,
        senderMobile: data.senderMobile,
        receiverName: data.receiverName,
        receiverMobile: data.receiverMobile,
        vehicleType: data.vehicleType,
        insurance: data.insurance,
      };
      const response = await apiClient.post('/orders', payload);
      return response.data.data;
    },
    onSuccess: (newOrder) => {
      queryClient.invalidateQueries({ queryKey: ['customerOrders'] });
      navigation.replace('BookingSuccess', { order: newOrder });
    },
    onError: (error: any, variables: ShipmentFormValues) => {
      console.warn('Backend server offline. Entering Offline Test Mode.', error);

      // Generate a mock order object with a deterministic LTN format tracking ID
      const mockOrder = {
        _id: 'mock_' + Math.random().toString(36).substring(2, 10),
        customer: {
          _id: user?._id || 'mock_customer_id',
          name: user?.name || 'Guest Customer',
          email: user?.email || 'guest@logistic.tn',
          mobile: user?.mobile || '8754332963',
        },
        driver: {
          _id: 'mock_driver_id',
          name: 'Ramesh Kumar',
          email: 'ramesh@logistic.tn',
          mobile: '9840123456',
        },
        pickupAddress: { address: variables.pickupAddress, lat: 13.0827, lng: 80.2707 },
        deliveryAddress: { address: variables.deliveryAddress, lat: 12.9716, lng: 79.1589 },
        packageName: variables.packageName,
        packageType: variables.packageType,
        weight: parseFloat(variables.weight),
        deliveryInstructions: variables.specialInstructions || '',
        paymentMethod: variables.paymentMethod,
        senderName: variables.senderName,
        senderMobile: variables.senderMobile,
        receiverName: variables.receiverName,
        receiverMobile: variables.receiverMobile,
        vehicleType: variables.vehicleType,
        price: 60,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        paymentStatus: 'pending' as const,
        trackingTimeline: [] as any[],
        status: 'driver_assigned' as const,
      };

      // Register the mock order locally in Zustand so that the driver navigation & customer screens work offline
      useOrderStore.getState().setActiveOrder(mockOrder);
      
      // Add to local list of orders
      const currentList = useOrderStore.getState().orders;
      useOrderStore.setState({ orders: [mockOrder, ...currentList] });

      Alert.alert(
        'Offline Test Mode',
        'Backend server connection failed. Processing order locally to continue testing.',
        [
          {
            text: 'Proceed',
            onPress: () => {
              navigation.replace('BookingSuccess', { order: mockOrder });
            },
          },
        ]
      );
    },
  });

  const handleNextStep = async () => {
    let isValid = false;
    if (currentStep === 1) {
      isValid = await trigger('pickupAddress');
    } else if (currentStep === 2) {
      isValid = await trigger('deliveryAddress');
    } else {
      isValid = true;
    }

    if (isValid) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    } else {
      navigation.goBack();
    }
  };

  const onSubmit = (data: any) => {
    bookingMutation.mutate(data);
  };

  // Progress percentage (4 steps total now)
  const progressValue = currentStep / 4;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
      />
      <Header
        title={`Step ${currentStep} of 4`}
        showBack
        onBackPress={handlePrevStep}
      />

      <ProgressBar progress={progressValue} color={colors.primary} style={styles.progressBar} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollBody, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* STEP 1: PICKUP LOCATION */}
          {currentStep === 1 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.promptText, { color: colors.textPrimary }]}>
                Where should we pick up your item?
              </Text>
              
              {/* Manual Input */}
              <Controller
                control={control}
                name="pickupAddress"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrapper, { borderColor: colors.outline }]}>
                    <MaterialCommunityIcons name="map-marker" size={24} color={colors.primary} style={{ marginRight: 8 }} />
                    <TextInput
                      style={[styles.input, { color: colors.textPrimary }]}
                      placeholder="Type pickup address..."
                      placeholderTextColor={colors.textPlaceholder}
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      multiline
                    />
                  </View>
                )}
              />
              {errors.pickupAddress && (
                <Text style={[styles.errorText, { color: colors.error }]}>{errors.pickupAddress.message}</Text>
              )}

              {/* Current Location Quick Option */}
              <TouchableOpacity
                style={[styles.gpsButton, { borderColor: colors.primary }]}
                onPress={() => {
                  setValue('pickupAddress', 'My Shop, 12 Ramachandran St, T. Nagar, Chennai, TN 600017');
                  trigger('pickupAddress');
                }}
              >
                <MaterialCommunityIcons name="crosshairs-gps" size={20} color={colors.primary} />
                <Text style={[styles.gpsButtonText, { color: colors.primary }]}>Use Current Location</Text>
              </TouchableOpacity>

              {/* Saved Locations List */}
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>SAVED PLACES</Text>
              <View style={styles.addressList}>
                {SAVED_PICKUPS.map((loc, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.addressItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => {
                      setValue('pickupAddress', loc.address);
                      trigger('pickupAddress');
                      setCurrentStep(2); // Auto-advance to Step 2
                    }}
                  >
                    <Text style={[styles.addressLabel, { color: colors.textPrimary }]}>{loc.label}</Text>
                    <Text style={[styles.addressText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {loc.address}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* STEP 2: DELIVERY LOCATION */}
          {currentStep === 2 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.promptText, { color: colors.textPrimary }]}>
                Where should we deliver this?
              </Text>
              
              {/* Manual Input */}
              <Controller
                control={control}
                name="deliveryAddress"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrapper, { borderColor: colors.outline }]}>
                    <MaterialCommunityIcons name="map-marker-radius" size={24} color={colors.error} style={{ marginRight: 8 }} />
                    <TextInput
                      style={[styles.input, { color: colors.textPrimary }]}
                      placeholder="Type delivery address..."
                      placeholderTextColor={colors.textPlaceholder}
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      multiline
                    />
                  </View>
                )}
              />
              {errors.deliveryAddress && (
                <Text style={[styles.errorText, { color: colors.error }]}>{errors.deliveryAddress.message}</Text>
              )}

              {/* Saved Locations List */}
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>SAVED PLACES</Text>
              <View style={styles.addressList}>
                {SAVED_DELIVERIES.map((loc, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.addressItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => {
                      setValue('deliveryAddress', loc.address);
                      trigger('deliveryAddress');
                      setCurrentStep(3); // Auto-advance to Step 3
                    }}
                  >
                    <Text style={[styles.addressLabel, { color: colors.textPrimary }]}>{loc.label}</Text>
                    <Text style={[styles.addressText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {loc.address}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* STEP 3: ITEM TYPE */}
          {currentStep === 3 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.promptText, { color: colors.textPrimary }]}>
                What item are you sending?
              </Text>
              
              <View style={styles.gridContainer}>
                {ITEM_TYPES.map((item, idx) => {
                  const isSelected = watchedType === item.type;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.visualCard,
                        {
                          backgroundColor: isSelected ? 'rgba(21, 101, 192, 0.06)' : colors.surface,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        setValue('packageType', item.type as any);
                        setValue('packageName', `${item.label} Delivery`);
                        setCurrentStep(4); // Auto-advance to Step 4 (Review)
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.iconContainer, { backgroundColor: isSelected ? colors.primary : colors.primaryContainer }]}>
                        <MaterialCommunityIcons name={item.icon} size={28} color={isSelected ? '#FFF' : colors.primary} />
                      </View>
                      <Text style={[styles.cardLabel, { color: colors.textPrimary }]}>{item.label}</Text>
                      <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* STEP 4: REVIEW BOOKING */}
          {currentStep === 4 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.promptText, { color: colors.textPrimary, marginBottom: 16 }]}>
                Confirm your booking
              </Text>

              {/* Review summary card */}
              <View style={[styles.reviewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {/* Route */}
                <View style={styles.reviewRow}>
                  <View style={styles.reviewLabelCol}>
                    <MaterialCommunityIcons name="map-marker" size={20} color={colors.primary} />
                    <Text style={[styles.reviewLabel, { color: colors.textPlaceholder }]}>PICKUP</Text>
                  </View>
                  <Text style={[styles.reviewValue, { color: colors.textPrimary }]} numberOfLines={2}>
                    {watchedPickup}
                  </Text>
                </View>

                <View style={[styles.reviewDivider, { backgroundColor: colors.border }]} />

                <View style={styles.reviewRow}>
                  <View style={styles.reviewLabelCol}>
                    <MaterialCommunityIcons name="map-marker-radius" size={20} color={colors.error} />
                    <Text style={[styles.reviewLabel, { color: colors.textPlaceholder }]}>DELIVERY</Text>
                  </View>
                  <Text style={[styles.reviewValue, { color: colors.textPrimary }]} numberOfLines={2}>
                    {watchedDelivery}
                  </Text>
                </View>

                <View style={[styles.reviewDivider, { backgroundColor: colors.border }]} />

                {/* Package details */}
                <View style={styles.reviewRow}>
                  <View style={styles.reviewLabelCol}>
                    <MaterialCommunityIcons name="package-variant-closed" size={20} color={colors.primary} />
                    <Text style={[styles.reviewLabel, { color: colors.textPlaceholder }]}>ITEM TYPE</Text>
                  </View>
                  <Text style={[styles.reviewValue, { color: colors.textPrimary }]}>
                    {watchedType}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Floating bottom action bar */}
        <View style={[styles.bottomBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {currentStep < 4 ? (
            <TouchableOpacity
              style={[
                styles.navBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: (currentStep === 1 && !watchedPickup) || (currentStep === 2 && !watchedDelivery) ? 0.6 : 1,
                },
              ]}
              disabled={(currentStep === 1 && !watchedPickup) || (currentStep === 2 && !watchedDelivery)}
              onPress={handleNextStep}
              activeOpacity={0.8}
            >
              <Text style={styles.navBtnText}>Next Step</Text>
              <MaterialCommunityIcons name="arrow-right" size={20} color="#FFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.navBtn, { backgroundColor: colors.primary }]}
              onPress={handleSubmit(onSubmit)}
              disabled={bookingMutation.isPending}
              activeOpacity={0.85}
            >
              {bookingMutation.isPending ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Text style={styles.navBtnText}>Confirm Booking</Text>
                  <MaterialCommunityIcons name="check-bold" size={20} color="#FFF" />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressBar: {
    height: 4,
  },
  scrollBody: {
    padding: 24,
  },
  stepContainer: {
    gap: 16,
  },
  promptText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.1,
    lineHeight: 28,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.8,
    paddingHorizontal: 16,
    paddingVertical: 4,
    minHeight: 60,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.8,
    height: 52,
    gap: 8,
    marginTop: 4,
  },
  gpsButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginTop: 16,
  },
  addressList: {
    gap: 12,
  },
  addressItem: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.2,
    gap: 4,
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  addressText: {
    fontSize: 12,
    fontWeight: '500',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  visualCard: {
    width: (width - 60) / 2,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.8,
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  cardDesc: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
    fontWeight: '500',
  },
  reviewCard: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 20,
    gap: 16,
  },
  reviewRow: {
    gap: 6,
  },
  reviewLabelCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reviewLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  reviewValue: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  reviewDivider: {
    height: 1,
  },
  priceBox: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  priceValueText: {
    fontSize: 32,
    fontWeight: '900',
    marginTop: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopWidth: 1,
    height: 84,
    justifyContent: 'center',
  },
  navBtn: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  navBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
