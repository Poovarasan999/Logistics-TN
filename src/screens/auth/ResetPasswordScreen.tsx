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
import { apiClient } from '../../api/client';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

export default function ResetPasswordScreen({ route, navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const initialEmail = route?.params?.email || '';
  const [email, setEmail] = useState(initialEmail);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Focus states
  const [emailFocused, setEmailFocused] = useState(false);
  const [tokenFocused, setTokenFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleResetPassword = async () => {
    if (!token.trim()) {
      Alert.alert('Missing Code', 'Please enter the reset code sent to your email.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/reset-password', {
        email,
        token,
        newPassword,
      });

      if (response.data && response.data.success) {
        Alert.alert(
          'Password Updated',
          'Your password has been successfully updated. Please login with your new credentials.',
          [{ text: 'Login', onPress: () => navigation.navigate('Login') }]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Reset failed.');
      }
    } catch (error: any) {
      console.error(error);
      const errMsg = error.response?.data?.message || 'Server connection failed.';
      Alert.alert('Error', errMsg);
    } finally {
      setIsLoading(false);
    }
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
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.headerContainer}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>NEW PASSWORD</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Enter the code and select a password</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          
          {/* Email */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Email Address</Text>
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
              onBlur={() => setEmailFocused(false)}
              onFocus={() => setEmailFocused(true)}
              onChangeText={setEmail}
              value={email}
            />
          </View>

          {/* Reset Code */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Reset Code / Token</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? '#0F172A' : '#FAFAFA',
                  borderColor: tokenFocused ? colors.primary : colors.outline,
                  color: colors.textPrimary,
                },
              ]}
              placeholder="Enter code"
              placeholderTextColor={colors.textPlaceholder}
              onBlur={() => setTokenFocused(false)}
              onFocus={() => setTokenFocused(true)}
              onChangeText={setToken}
              value={token}
            />
          </View>

          {/* New Password */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>New Password</Text>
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
              onBlur={() => setPasswordFocused(false)}
              onFocus={() => setPasswordFocused(true)}
              onChangeText={setNewPassword}
              value={newPassword}
            />
          </View>

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.primary }]}
            onPress={handleResetPassword}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <Text style={styles.btnText}>Change Password</Text>
            )}
          </TouchableOpacity>
        </View>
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
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  btn: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
