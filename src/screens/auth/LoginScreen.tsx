import React, { useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { ENDPOINTS } from '../../api/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Path, Circle } from 'react-native-svg';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RoleType = 'driver' | 'admin';

export default function LoginScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();
  
  const statusBarHeight = Platform.OS === 'ios'
    ? Math.max(insets?.top || 0, 44)
    : Math.max(insets?.top || 0, StatusBar.currentHeight || 24);
  
  const { login: setStoreLogin, rememberMe, setRememberMe } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Selected Role Tab State for user clarity
  const [selectedRole, setSelectedRole] = useState<RoleType>('driver');

  // Input focus states for styling
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Button micro-interaction scale
  const buttonScale = useSharedValue(1);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
  console.log('=== LOGIN START ===');
  console.log('Selected Role:', selectedRole);
  console.log('Form Data:', data);
    setIsLoading(true);
    try {
      // Append the selected role to coordinate login validation if required,
      // but backend authenticates based on credentials and returns the user's registered role.
      const response = await apiClient.post(ENDPOINTS.AUTH.LOGIN, {
        ...data,
        loginRole: selectedRole, // Send intended role for validation
      });
      
      if (response.data && response.data.success) {
        const { user, accessToken, refreshToken } = response.data.data;
        
        // Verify that the user's actual role matches the selected login role
        if (user.role !== selectedRole) {
          Alert.alert(
            'Role Mismatch', 
            `This account is registered as a ${user.role.toUpperCase()}. Please select the correct tab.`
          );
          setIsLoading(false);
          return;
        }

        await setStoreLogin(user, accessToken, refreshToken);
      } else {
        Alert.alert('Login Failed', response.data.message || 'Invalid email or password.');
      }
    } catch (error: any) {
      console.error(error);
      const errMsg = error.response?.data?.message || 'Server connection failed. Check connection settings.';
      Alert.alert('Connection Error', errMsg);
    } finally {
      setIsLoading(false);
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
        translucent={false}
      />

      {/* Back Button */}
      <TouchableOpacity
        style={[
          styles.backButton,
          {
            top: 16 + (insets?.top || 0),
          },
        ]}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
      </TouchableOpacity>

      {/* Floating Theme Switcher */}
      <TouchableOpacity
        style={[
          styles.themeToggle,
          {
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.05)',
            borderColor: colors.border,
            top: 16 + statusBarHeight,
          },
        ]}
        onPress={toggleTheme}
        activeOpacity={0.8}
      >
        <Text style={[styles.themeToggleText, { color: colors.textPrimary }]}>
          {isDark ? 'LIGHT' : 'DARK'}
        </Text>
      </TouchableOpacity>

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
            <Svg width={54} height={54} viewBox="0 0 100 100">
              {/* Cargo Box */}
              <Path
                d="M 43,29 L 87,29 C 87.5,29 88,29.5 88,30 L 88,60 C 88,60.5 87.5,61 87,61 L 43,61 Z"
                fill={colors.primary}
              />
              
              {/* Cabin & Chassis Frame */}
              <Path
                d="M 12,55 L 18,55 L 18,61 C 18,61.5 18.5,62 19,62 L 87,62 C 87.5,62 88,61.5 88,61 L 88,58 L 86,58 C 86,52 80,48 80,48 L 74,48 L 74,61 H 41 L 41,33 H 28 C 27,33 26.2,33.5 25.8,34.4 L 21.5,45 L 14.5,47 C 13,47.5 13,49 13,50 L 13,55 H 11 Z"
                fill={colors.primary}
              />
              
              {/* Cabin Window (cutout) */}
              <Path d="M 28,36 L 38,36 L 38,45 L 24.5,45 Z" fill={colors.surface} />
              
              {/* Headlight (dot) */}
              <Circle cx="15.5" cy="51" r="2.5" fill={colors.surface} />
              
              {/* Left Wheel Well and Wheel */}
              <Circle cx="27" cy="61" r="11" fill={colors.surface} />
              <Circle cx="27" cy="61" r="8" fill={colors.primary} />
              <Circle cx="27" cy="61" r="4" fill={colors.surface} />
              
              {/* Right Wheel Well and Wheel */}
              <Circle cx="73" cy="61" r="11" fill={colors.surface} />
              <Circle cx="73" cy="61" r="8" fill={colors.primary} />
              <Circle cx="73" cy="61" r="4" fill={colors.surface} />
            </Svg>
          </Animated.View>
          <Animated.Text
            entering={FadeInDown.delay(100).duration(500).springify()}
            style={[styles.title, { color: colors.textPrimary }]}
          >
            LOGISTICS TN
          </Animated.Text>
          <Animated.Text
            entering={FadeInDown.delay(180).duration(500).springify()}
            style={[styles.subtitle, { color: colors.textSecondary, letterSpacing: 3 }]}
          >
            ENTERPRISE SUITE
          </Animated.Text>
        </View>

        {/* Professional Form Card */}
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
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Account Sign In</Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            Please select your role and enter credentials
          </Text>

          {/* 3-Role Segmented Switcher */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Role Access</Text>
            <View style={[styles.tabContainer, { backgroundColor: isDark ? '#0F172A' : '#F1F5F9' }]}>

              {/* Driver */}
              <TouchableOpacity
                style={[
                  styles.tab,
                  selectedRole === 'driver' && [styles.activeTab, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }],
                ]}
                onPress={() => setSelectedRole('driver')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color: selectedRole === 'driver' ? colors.primary : colors.textPlaceholder,
                      fontWeight: selectedRole === 'driver' ? '700' : '500',
                    },
                  ]}
                >
                  Driver
                </Text>
              </TouchableOpacity>

              {/* Admin */}
              <TouchableOpacity
                style={[
                  styles.tab,
                  selectedRole === 'admin' && [styles.activeTab, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }],
                ]}
                onPress={() => setSelectedRole('admin')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color: selectedRole === 'admin' ? colors.primary : colors.textPlaceholder,
                      fontWeight: selectedRole === 'admin' ? '700' : '500',
                    },
                  ]}
                >
                  Admin
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Email Address */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Email Address</Text>
            <Controller
              control={control}
              name="email"
              rules={{ required: true }}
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
                  placeholder="name@company.com"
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
            {errors.email && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.email.message}</Text>
            )}
          </View>

          {/* Password */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Password</Text>
            <Controller
              control={control}
              name="password"
              rules={{ required: true }}
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={styles.passwordWrapper}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                        borderColor: passwordFocused ? colors.primary : colors.outline,
                        color: colors.textPrimary,
                        flex: 1,
                      },
                    ]}
                    placeholder="Enter password"
                    placeholderTextColor={colors.textPlaceholder}
                    secureTextEntry={!showPassword}
                    onBlur={() => {
                      onBlur();
                      setPasswordFocused(false);
                    }}
                    onFocus={() => setPasswordFocused(true)}
                    onChangeText={onChange}
                    value={value}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.6}
                  >
                    <Text style={[styles.eyeButtonText, { color: colors.primary }]}>
                      {showPassword ? 'HIDE' : 'SHOW'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            />
            {errors.password && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.password.message}</Text>
            )}
          </View>

          {/* Remember Me & Forgot row */}
          <View style={styles.rememberRow}>
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: colors.outline,
                    backgroundColor: rememberMe ? colors.primary : 'transparent',
                  },
                ]}
              >
                {rememberMe && <Text style={styles.checkboxCheck}>✓</Text>}
              </View>
              <Text style={[styles.checkboxLabel, { color: colors.textSecondary }]}>Remember Me</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} activeOpacity={0.7}>
              <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {/* Sign In Button */}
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
              onPress={handleSubmit(onSubmit)}
              disabled={isLoading}
              activeOpacity={1}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.btnText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Register Navigation Row */}
          <View style={styles.registerRow}>
            <Text style={{ color: colors.textSecondary }}>Need an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} activeOpacity={0.7}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Register Now</Text>
            </TouchableOpacity>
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
  themeToggle: {
    position: 'absolute',
    right: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    zIndex: 10,
  },
  themeToggleText: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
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
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.2,
  },
  cardSubtitle: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 18,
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
    letterSpacing: 0.2,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    height: '100%',
    justifyContent: 'center',
  },
  eyeButtonText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  errorText: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxCheck: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  forgotText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  btn: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
});
