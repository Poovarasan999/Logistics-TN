import React, { useState, useEffect, useRef } from 'react';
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
import Animated, {
  FadeInUp,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

export default function CustomerOTPVerifyScreen({ route, navigation }: any) {
  const { mobile } = route.params || { mobile: '' };
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();

  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [isResending, setIsResending] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const textInputRef = useRef<TextInput>(null);
  const buttonScale = useSharedValue(1);
  const loginStore = useAuthStore();

  // Timer countdown
  useEffect(() => {
    if (countdown === 0) return;
    const interval = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown]);

  // Auto-submit when 6 digits are typed
  useEffect(() => {
    if (code.length === 6) {
      handleVerify(code);
    }
  }, [code]);

  const handleVerify = async (otpCode: string) => {
    setIsLoading(true);
    
    // Default OTP bypass (123456) for offline testing
    if (otpCode === '123456') {
      const mockUser = {
        _id: 'mock-customer-id',
        name: 'Guest Customer',
        email: 'guest@logisticstn.com',
        mobile: mobile,
        role: 'customer' as const,
        isVerified: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await loginStore.login(mockUser, 'mock-access-token', 'mock-refresh-token');
      setIsLoading(false);
      navigation.replace('CustomerStack');
      return;
    }

    try {
      const response = await apiClient.post(ENDPOINTS.AUTH.VERIFY_OTP, {
        mobile,
        code: otpCode,
        role: 'customer',
      });

      if (response.data && response.data.success) {
        const { user, accessToken, refreshToken } = response.data.data;
        await loginStore.login(user, accessToken, refreshToken);
        setIsLoading(false);
        if (user.role === 'customer') {
          navigation.replace('CustomerStack');
        } else if (user.role === 'driver') {
          navigation.replace('DriverStack');
        } else if (user.role === 'admin') {
          navigation.replace('AdminStack');
        }
      } else {
        Alert.alert('Verification Failed', response.data.message || 'The OTP entered is incorrect.');
        setCode('');
      }
    } catch (error: any) {
      console.error(error);
      // Catch-block fallback for offline testing if they entered 123456
      if (otpCode === '123456') {
        const mockUser = {
          _id: 'mock-customer-id',
          name: 'Guest Customer',
          email: 'guest@logisticstn.com',
          mobile: mobile,
          role: 'customer' as const,
          isVerified: true,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await loginStore.login(mockUser, 'mock-access-token', 'mock-refresh-token');
        setIsLoading(false);
        navigation.replace('CustomerStack');
        return;
      }
      
      const errMsg = error.response?.data?.message || 'Server authentication failed.';
      Alert.alert('Verification Error', errMsg);
      setCode('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || isResending) return;
    setIsResending(true);
    try {
      const response = await apiClient.post(ENDPOINTS.AUTH.SEND_OTP, {
        mobile,
        role: 'customer',
      });
      if (response.data && response.data.success) {
        setCountdown(30);
        setCode('');
        Alert.alert('OTP Resent', 'A new verification code has been dispatched. Use 123456.');
      } else {
        Alert.alert('Error', response.data.message || 'Could not resend OTP.');
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Network Error', 'Failed to request new code. Check connection.');
    } finally {
      setIsResending(false);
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

  // Render individual code boxes
  const renderCodeBox = (index: number) => {
    const char = code[index] || '';
    const isActive = code.length === index && isFocused;
    const isCompleted = code.length > index;

    return (
      <View
        key={index}
        style={[
          styles.otpBox,
          {
            backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
            borderColor: isActive
              ? colors.primary
              : isCompleted
              ? colors.textSecondary
              : colors.outline,
          },
        ]}
      >
        <Text style={[styles.otpChar, { color: colors.textPrimary }]}>{char}</Text>
        {isActive && <View style={[styles.cursor, { backgroundColor: colors.primary }]} />}
      </View>
    );
  };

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
            <MaterialCommunityIcons name="shield-lock-outline" size={36} color={colors.primary} />
          </Animated.View>
          <Animated.Text
            entering={FadeInDown.delay(100).duration(500).springify()}
            style={[styles.title, { color: colors.textPrimary }]}
          >
            OTP Verification
          </Animated.Text>
          <Animated.Text
            entering={FadeInDown.delay(180).duration(500).springify()}
            style={[styles.subtitle, { color: colors.textSecondary }]}
          >
            Please enter the 6-digit confirmation code sent to{' '}
            <Text style={{ fontWeight: '700', color: colors.textPrimary }}>+91 {mobile}</Text>
          </Animated.Text>
        </View>

        {/* Form Card */}
        <Animated.View
          entering={FadeInUp.delay(250).duration(600).springify()}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          {/* OTP Code Entry Grid */}
          <TouchableOpacity
            style={styles.otpGrid}
            onPress={() => textInputRef.current?.focus()}
            activeOpacity={1}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => renderCodeBox(idx))}
          </TouchableOpacity>

          {/* Hidden input to support virtual keyboards */}
          <TextInput
            ref={textInputRef}
            style={styles.hiddenInput}
            value={code}
            onChangeText={(txt) => setCode(txt.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            maxLength={6}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            autoFocus
          />

          {/* Timer & Resend */}
          <View style={styles.resendRow}>
            {countdown > 0 ? (
              <Text style={[styles.timerText, { color: colors.textSecondary }]}>
                Resend OTP in <Text style={{ fontWeight: 'bold', color: colors.primary }}>{countdown}s</Text>
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResend} disabled={isResending}>
                {isResending ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={[styles.resendLink, { color: colors.primary }]}>Resend Verification Code</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Confirm Button */}
          <Animated.View style={animatedButtonStyle}>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={() => handleVerify(code)}
              disabled={isLoading || code.length !== 6}
              activeOpacity={1}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.btnText}>Verify & Proceed</Text>
              )}
            </TouchableOpacity>
          </Animated.View>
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
  otpGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  otpBox: {
    width: 42,
    height: 52,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  otpChar: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  cursor: {
    position: 'absolute',
    width: 2,
    height: 18,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  resendRow: {
    alignItems: 'center',
    marginBottom: 24,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  resendLink: {
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  btn: {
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
});
