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
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Path, Circle } from 'react-native-svg';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { themeColors } from '../../theme/colors';

const TRANSLATIONS = {
  en: {
    title: 'Enter Mobile Number',
    subtitle: 'We will send a 6-digit OTP verification code to verify your profile.',
    label: 'Mobile Number',
    btn: 'Send OTP',
    agree: "By continuing, you agree to TN Logistics' Terms of Service and Privacy Policy.",
    orText: '─ OR ─',
    guestBtn: 'Explore as Guest',
    staffLink: 'Driver & Staff Access',
  },
  ta: {
    title: 'கைபேசி எண்ணை உள்ளிடவும்',
    subtitle: 'உங்கள் சுயவிவரத்தை சரிபார்க்க 6 இலக்க OTP குறியீட்டை அனுப்புவோம்.',
    label: 'கைபேசி எண்',
    btn: 'OTP அனுப்பவும்',
    agree: 'தொடர்வதன் மூலம், நீங்கள் டிஎன் லாஜிஸ்டிக்ஸின் சேவை விதிமுறைகள் மற்றும் தனியுரிமைக் கொள்கையை ஒப்புக்கொள்கிறீர்கள்.',
    orText: '─ அல்லது ─',
    guestBtn: 'விருந்தினராக ஆராயுங்கள்',
    staffLink: 'ஓட்டுநர் மற்றும் ஊழியர் உள்நுழைவு',
  },
};

const mobileSchema = z.object({
  mobile: z
    .string()
    .min(10, 'Mobile number must be at least 10 digits')
    .max(10, 'Mobile number must be exactly 10 digits')
    .regex(/^[0-9]+$/, 'Mobile number must contain only numbers'),
});

type MobileFormValues = z.infer<typeof mobileSchema>;

export default function CustomerMobileLoginScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const language = useAppStore((state) => state.language);
  const insets = useSafeAreaInsets();
  const { login } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const buttonScale = useSharedValue(1);

  const handleGuestLogin = async () => {
    const guestProfile = {
      _id: 'guest_' + Date.now(),
      name: 'Guest Explorer',
      email: 'guest@logisticpro.com',
      mobile: '9999999999',
      role: 'customer' as const,
      isVerified: true,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await login(guestProfile, 'guest_access_token', 'guest_refresh_token');
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<MobileFormValues>({
    resolver: zodResolver(mobileSchema),
    defaultValues: {
      mobile: '',
    },
  });

  const onSubmit = async (data: MobileFormValues) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post(ENDPOINTS.AUTH.SEND_OTP, {
        mobile: data.mobile,
        role: 'customer',
      });

      if (response.data && response.data.success) {
        Alert.alert(
          'OTP Sent',
          response.data.message || 'OTP sent successfully. Use 123456.',
          [
            {
              text: 'Verify Now',
              onPress: () => {
                navigation.navigate('CustomerOTPVerify', { mobile: data.mobile });
              },
            },
          ]
        );
      } else {
        Alert.alert('Verification Failed', response.data.message || 'Error occurred while sending OTP.');
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert(
        'Offline Test Mode',
        'Could not connect to server. Proceeding in offline test mode. Use default verification code 123456.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('CustomerOTPVerify', { mobile: data.mobile });
            },
          },
        ]
      );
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

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      <TouchableOpacity
        style={[styles.backButton, { top: Math.max(insets?.top || 0, 16) }]}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={[styles.scrollContainer, { paddingTop: Math.max(insets?.top || 0, 40) + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Visual Badge */}
        <View style={styles.headerContainer}>
          <Animated.View
            entering={ZoomIn.duration(600).springify()}
            style={[styles.logoBadge, { borderColor: colors.primary }]}
          >
            <Svg width={52} height={52} viewBox="0 0 100 100">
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
            {TRANSLATIONS[language].title}
          </Animated.Text>
          <Animated.Text
            entering={FadeInDown.delay(180).duration(500).springify()}
            style={[styles.subtitle, { color: colors.textSecondary }]}
          >
            {TRANSLATIONS[language].subtitle}
          </Animated.Text>
        </View>

        {/* Input Card */}
        <Animated.View
          entering={FadeInUp.delay(250).duration(600).springify()}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{TRANSLATIONS[language].label}</Text>
            <Controller
              control={control}
              name="mobile"
              render={({ field: { onChange, onBlur, value } }) => (
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                      borderColor: isFocused ? colors.primary : colors.outline,
                    },
                  ]}
                >
                  <View style={styles.countryCode}>
                    <Text style={[styles.countryCodeText, { color: colors.textSecondary }]}>+91</Text>
                    <View style={[styles.divider, { backgroundColor: colors.outline }]} />
                  </View>
                  <TextInput
                    style={[styles.input, { color: colors.textPrimary }]}
                    placeholder="98765 43210"
                    placeholderTextColor={colors.textPlaceholder}
                    keyboardType="phone-pad"
                    maxLength={10}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => {
                      onBlur();
                      setIsFocused(false);
                    }}
                    onChangeText={onChange}
                    value={value}
                  />
                </View>
              )}
            />
            {errors.mobile && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errors.mobile.message}</Text>
            )}
          </View>

          {/* Action Button */}
          <Animated.View style={animatedButtonStyle}>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={handleSubmit(onSubmit)}
              disabled={isLoading}
              activeOpacity={1}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Text style={styles.btnText}>{TRANSLATIONS[language].btn}</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color="#FFF" style={{ marginLeft: 4 }} />
                </>
              )}
            </TouchableOpacity>
          </Animated.View>

          <Text style={[styles.legalText, { color: colors.textPlaceholder }]}>
            {TRANSLATIONS[language].agree}
          </Text>

          <Text style={[styles.orText, { color: colors.textPlaceholder }]}>
            {TRANSLATIONS[language].orText}
          </Text>

          <TouchableOpacity
            style={[styles.guestBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={handleGuestLogin}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="account-search-outline" size={20} color={colors.textPrimary} style={{ marginRight: 8 }} />
            <Text style={[styles.guestBtnText, { color: colors.textPrimary }]}>{TRANSLATIONS[language].guestBtn}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.staffLinkBtn}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={[styles.staffLinkText, { color: colors.primary }]}>{TRANSLATIONS[language].staffLink}</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  scrollContainer: {
    padding: 24,
    justifyContent: 'center',
    flexGrow: 1,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 8,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 12,
  },
  card: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    height: 54,
    paddingHorizontal: 16,
  },
  countryCode: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  countryCodeText: {
    fontSize: 15,
    fontWeight: 'bold',
    marginRight: 8,
  },
  divider: {
    width: 1.5,
    height: 20,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    padding: 0,
  },
  errorText: {
    fontSize: 11,
    marginTop: 6,
    fontWeight: '600',
  },
  btn: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  legalText: {
    fontSize: 11,
    marginTop: 20,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 10,
  },
  orText: {
    textAlign: 'center',
    marginVertical: 14,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  guestBtn: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  guestBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  staffLinkBtn: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  staffLinkText: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
