import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import Animated, {
  FadeInUp,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { apiClient } from '../../api/client';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { themeColors } from '../../theme/colors';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  mobile: z.string().min(10, 'Mobile must be at least 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['customer', 'driver']),
  licenseNumber: z.string().optional(),
  vehicleType: z.enum(['Bike', 'Scooter', 'Mini Truck', 'Cargo Van', 'Heavy Truck']).optional(),
  licensePlate: z.string().optional(),
}).refine(data => {
  if (data.role === 'driver') {
    return !!data.licenseNumber && !!data.vehicleType && !!data.licensePlate;
  }
  return true;
}, {
  message: "Driver license & vehicle details are required for driver registration",
  path: ["licenseNumber"]
});

type RegisterFormValues = z.infer<typeof registerSchema>;

const vehicleTypes = ['Bike', 'Scooter', 'Mini Truck', 'Cargo Van', 'Heavy Truck'];

export default function RegisterScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'customer' | 'driver'>('customer');

  // Input focus states for styling
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [mobileFocused, setMobileFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [licenseFocused, setLicenseFocused] = useState(false);
  const [plateFocused, setPlateFocused] = useState(false);

  // Button micro-interaction scale
  const buttonScale = useSharedValue(1);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      mobile: '',
      password: '',
      role: 'customer',
      licenseNumber: '',
      vehicleType: 'Bike',
      licensePlate: '',
    },
  });

  const handleRoleChange = (role: 'customer' | 'driver') => {
    setSelectedRole(role);
    setValue('role', role);
  };

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/register', data, { timeout: 3000 });
      if (response.data && response.data.success) {
        try {
          const loginRes = await apiClient.post('/auth/login', {
            email: data.email,
            password: data.password,
          });
          if (loginRes.data && loginRes.data.success) {
            const { user, accessToken, refreshToken } = loginRes.data.data;
            Alert.alert(
              'Registration Success',
              selectedRole === 'driver'
                ? 'Your driver account has been created successfully! Logging in...'
                : 'Your account has been created successfully! Logging in...',
              [{
                text: 'OK',
                onPress: async () => {
                  await useAuthStore.getState().login(user, accessToken, refreshToken);
                }
              }]
            );
            return;
          }
        } catch (loginErr) {
          console.log('[RegisterScreen] Auto-login failed, falling back to login screen navigation.', loginErr);
        }

        Alert.alert(
          'Registration Success',
          'Your account has been created successfully. Please log in with your credentials.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
        return;
      } else {
        Alert.alert('Registration Failed', response.data.message || 'Database creation failed.');
        return;
      }
    } catch (error: any) {
      console.error(error);
      const errMsg = error.response?.data?.message || 'Server connection failed. Check connection settings.';
      Alert.alert('Registration Error', errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // Callback if form validation fails (prevents silent failures on hidden fields)
  const onInvalid = (formErrors: any) => {
    console.log('[RegisterScreen] Form validation failed:', formErrors);
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstError = formErrors[errorKeys[0]];
      Alert.alert('Validation Error', firstError.message || `Please check the ${errorKeys[0]} field.`);
    }
  };

  const handlePressIn = () => {
    buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const animatedButton = useAnimatedStyle(() => {
    return {
      transform: [{ scale: buttonScale.value }],
    };
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View style={styles.headerContainer}>
          <Animated.View
            entering={ZoomIn.duration(600).springify()}
            style={[
              styles.logoBadge,
              {
                borderColor: colors.primary,
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
              },
            ]}
          >
            <View style={styles.truckContainer}>
              <View style={[styles.truckCargo, { backgroundColor: colors.primary }]} />
              <View style={[styles.truckCabin, { backgroundColor: colors.primary }]} />
              <View style={[styles.truckWindow, { backgroundColor: colors.background }]} />
              <View style={[styles.truckWheel, { left: 14 }]} />
              <View style={[styles.truckWheel, { left: 31 }]} />
              <View style={[styles.truckGround, { backgroundColor: colors.primary }]} />
              <View style={[styles.truckSpeedLine1, { backgroundColor: colors.primary }]} />
              <View style={[styles.truckSpeedLine2, { backgroundColor: colors.primary }]} />
            </View>
          </Animated.View>
          <Animated.Text
            entering={FadeInDown.delay(100).duration(500).springify()}
            style={[styles.title, { color: colors.textPrimary }]}
          >
            CREATE ACCOUNT
          </Animated.Text>
          <Animated.Text
            entering={FadeInDown.delay(180).duration(500).springify()}
            style={[styles.subtitle, { color: colors.textSecondary }]}
          >
            Join Logistics TN Network
          </Animated.Text>
        </View>

        {/* Form Card */}
        <Animated.View
          entering={FadeInUp.delay(250).duration(600).springify()}
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View>
              {/* Custom Switch Tab */}
              <Text style={[styles.label, { color: colors.textPrimary }]}>Register Account As</Text>
              <View style={[styles.tabContainer, { backgroundColor: isDark ? '#0F172A' : '#F1F5F9' }]}>
                <TouchableOpacity
                  style={[
                    styles.tab,
                    selectedRole === 'customer' && [styles.activeTab, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }],
                  ]}
                  onPress={() => handleRoleChange('customer')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.tabText,
                      { color: selectedRole === 'customer' ? colors.primary : colors.textPlaceholder },
                    ]}
                  >
                    Customer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.tab,
                    selectedRole === 'driver' && [styles.activeTab, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }],
                  ]}
                  onPress={() => handleRoleChange('driver')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.tabText,
                      { color: selectedRole === 'driver' ? colors.primary : colors.textPlaceholder },
                    ]}
                  >
                    Driver
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Name */}
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Full Name</Text>
                <Controller
                  control={control}
                  name="name"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                          borderColor: nameFocused ? colors.primary : colors.outline,
                          color: colors.textPrimary,
                        },
                      ]}
                      placeholder="John Doe"
                      placeholderTextColor={colors.textPlaceholder}
                      onBlur={() => {
                        onBlur();
                        setNameFocused(false);
                      }}
                      onFocus={() => setNameFocused(true)}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {errors.name && <Text style={[styles.errorText, { color: colors.error }]}>{errors.name.message}</Text>}
              </View>

              {/* Email */}
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Email Address</Text>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                          borderColor: emailFocused ? colors.primary : colors.outline,
                          color: colors.textPrimary,
                        },
                      ]}
                      placeholder="name@example.com"
                      placeholderTextColor={colors.textPlaceholder}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      onBlur={() => {
                        onBlur();
                        setEmailFocused(false);
                      }}
                      onFocus={() => setEmailFocused(true)}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {errors.email && <Text style={[styles.errorText, { color: colors.error }]}>{errors.email.message}</Text>}
              </View>

              {/* Mobile */}
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Mobile Number</Text>
                <Controller
                  control={control}
                  name="mobile"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                          borderColor: mobileFocused ? colors.primary : colors.outline,
                          color: colors.textPrimary,
                        },
                      ]}
                      placeholder="9876543210"
                      placeholderTextColor={colors.textPlaceholder}
                      keyboardType="phone-pad"
                      onBlur={() => {
                        onBlur();
                        setMobileFocused(false);
                      }}
                      onFocus={() => setMobileFocused(true)}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {errors.mobile && <Text style={[styles.errorText, { color: colors.error }]}>{errors.mobile.message}</Text>}
              </View>

              {/* Password */}
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Password</Text>
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                          borderColor: passwordFocused ? colors.primary : colors.outline,
                          color: colors.textPrimary,
                        },
                      ]}
                      placeholder="Min 6 characters"
                      placeholderTextColor={colors.textPlaceholder}
                      secureTextEntry
                      onBlur={() => {
                        onBlur();
                        setPasswordFocused(false);
                      }}
                      onFocus={() => setPasswordFocused(true)}
                      onChangeText={onChange}
                      value={value}
                    />
                  )}
                />
                {errors.password && <Text style={[styles.errorText, { color: colors.error }]}>{errors.password.message}</Text>}
              </View>

              {/* Conditional Driver Fields */}
              {selectedRole === 'driver' && (
                <View style={styles.driverFieldsContainer}>
                  <Text style={[styles.sectionHeading, { color: colors.primary }]}>Driver License & Vehicle Details</Text>

                  {/* License Number */}
                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.textPrimary }]}>License Number</Text>
                    <Controller
                      control={control}
                      name="licenseNumber"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                              borderColor: licenseFocused ? colors.primary : colors.outline,
                              color: colors.textPrimary,
                            },
                          ]}
                          placeholder="DL-XXXXXXXXXXXX"
                          placeholderTextColor={colors.textPlaceholder}
                          onBlur={() => {
                            onBlur();
                            setLicenseFocused(false);
                          }}
                          onFocus={() => setLicenseFocused(true)}
                          onChangeText={onChange}
                          value={value}
                        />
                      )}
                    />
                    {errors.licenseNumber && (
                      <Text style={[styles.errorText, { color: colors.error }]}>{errors.licenseNumber.message}</Text>
                    )}
                  </View>

                  {/* Vehicle Type */}
                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.textPrimary }]}>Vehicle Type</Text>
                    <View style={styles.vehicleTypeSelector}>
                      {vehicleTypes.map((t) => (
                        <Controller
                          key={t}
                          control={control}
                          name="vehicleType"
                          render={({ field: { onChange, value } }) => (
                            <TouchableOpacity
                              style={[
                                styles.vehicleTypeBadge,
                                {
                                  borderColor: value === t ? colors.primary : colors.outline,
                                  backgroundColor: value === t ? (isDark ? 'rgba(99,102,241,0.1)' : '#F1F5F9') : 'transparent',
                                },
                              ]}
                              onPress={() => onChange(t)}
                              activeOpacity={0.8}
                            >
                              <Text
                                style={{
                                  color: value === t ? colors.primary : colors.textSecondary,
                                  fontSize: 11,
                                  fontWeight: 'bold',
                                }}
                              >
                                {t}
                              </Text>
                            </TouchableOpacity>
                          )}
                        />
                      ))}
                    </View>
                  </View>

                  {/* License Plate */}
                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.textPrimary }]}>License Plate Number</Text>
                    <Controller
                      control={control}
                      name="licensePlate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                              borderColor: plateFocused ? colors.primary : colors.outline,
                              color: colors.textPrimary,
                            },
                          ]}
                          placeholder="MH-12-XX-XXXX"
                          placeholderTextColor={colors.textPlaceholder}
                          autoCapitalize="characters"
                          onBlur={() => {
                            onBlur();
                            setPlateFocused(false);
                          }}
                          onFocus={() => setPlateFocused(true)}
                          onChangeText={onChange}
                          value={value}
                        />
                      )}
                    />
                    {errors.licensePlate && (
                      <Text style={[styles.errorText, { color: colors.error }]}>{errors.licensePlate.message}</Text>
                    )}
                  </View>
                </View>
              )}

              {/* Submit */}
              <Animated.View style={animatedButton}>
                <TouchableOpacity
                  style={[
                    styles.btn,
                    {
                      backgroundColor: colors.primary,
                    },
                  ]}
                  onPressIn={handlePressIn}
                  onPressOut={handlePressOut}
                  onPress={handleSubmit(onSubmit, onInvalid)}
                  disabled={isLoading}
                  activeOpacity={1}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <Text style={styles.btnText}>Register Now</Text>
                  )}
                </TouchableOpacity>
              </Animated.View>

              {/* Sign In Nav */}
              <View style={styles.signInNav}>
                <Text style={{ color: colors.textSecondary }}>Already have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Login')} activeOpacity={0.7}>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>Login</Text>
                </TouchableOpacity>
              </View>
            </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    justifyContent: 'center',
    flexGrow: 1,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  truckContainer: {
    width: 52,
    height: 34,
    position: 'relative',
  },
  truckCargo: {
    position: 'absolute',
    left: 8,
    top: 4,
    width: 28,
    height: 20,
    borderRadius: 3,
  },
  truckCabin: {
    position: 'absolute',
    left: 37,
    top: 9,
    width: 12,
    height: 15,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 2,
  },
  truckWindow: {
    position: 'absolute',
    left: 40,
    top: 11,
    width: 6,
    height: 4,
    borderTopRightRadius: 2,
  },
  truckWheel: {
    position: 'absolute',
    top: 22,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#000',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  truckGround: {
    position: 'absolute',
    bottom: 2,
    left: 4,
    right: 4,
    height: 2,
    opacity: 0.3,
  },
  truckSpeedLine1: {
    position: 'absolute',
    left: 2,
    top: 8,
    width: 4,
    height: 1.5,
    borderRadius: 1,
  },
  truckSpeedLine2: {
    position: 'absolute',
    left: 3,
    top: 14,
    width: 3,
    height: 1.5,
    borderRadius: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  card: {
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 3,
    height: 44,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.2,
  },
  formGroup: {
    marginBottom: 18,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  errorText: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  driverFieldsContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 18,
    marginTop: 8,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  vehicleTypeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  vehicleTypeBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginRight: 6,
    marginBottom: 6,
  },
  btn: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  btnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  signInNav: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  // OTP Verification Specific Styles
  otpTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  otpSubtitle: {
    fontSize: 12,
    marginTop: 6,
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 18,
  },
  otpInputContainer: {
    position: 'relative',
    marginVertical: 10,
  },
  hiddenOtpInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
    zIndex: 1,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    zIndex: 0,
  },
  otpBox: {
    width: 40,
    height: 46,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpChar: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  timerRow: {
    alignItems: 'center',
    marginVertical: 16,
  },
  timerText: {
    fontSize: 12,
  },
  resendLink: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  backButton: {
    marginTop: 16,
  },
});
