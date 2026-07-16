import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function SystemSettingsScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const [basePrice, setBasePrice] = useState('15.00');
  const [weightMultiplier, setWeightMultiplier] = useState('2.50');
  const [notifyOnNewUser, setNotifyOnNewUser] = useState(true);
  const [debugLogs, setDebugLogs] = useState(false);

  // API Host URL Config Override
  const [customApiUrl, setCustomApiUrl] = useState('');

  useEffect(() => {
    // Load current custom API URL if any exists
    AsyncStorage.getItem('CUSTOM_API_URL').then((url) => {
      if (url) {
        setCustomApiUrl(url);
      } else {
        setCustomApiUrl(apiClient.defaults.baseURL || '');
      }
    });
  }, []);

  const handleSaveSettings = async () => {
    try {
      // Save local server IP config override
      if (customApiUrl.trim()) {
        await AsyncStorage.setItem('CUSTOM_API_URL', customApiUrl.trim());
        apiClient.defaults.baseURL = customApiUrl.trim();
        console.log(`[Settings] Updated API baseURL to: ${customApiUrl.trim()}`);
      } else {
        await AsyncStorage.removeItem('CUSTOM_API_URL');
      }

      Alert.alert('Configuration Saved', 'System configurations and endpoints have been updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', 'Failed to save configuration details.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="System Config" />

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* API Connection URL Card */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Backend Server IP Settings</Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Android emulator points to: http://10.0.2.2:5000/api{'\n'}
            iOS simulator points to: http://localhost:5000/api
          </Text>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Connection Endpoint URL</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
              value={customApiUrl}
              onChangeText={setCustomApiUrl}
              placeholder="http://192.168.1.50:5000/api"
              placeholderTextColor={colors.textPlaceholder}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        </Card>

        {/* Pricing calculations Settings */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Shipment Pricing Configuration</Text>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Base Courier Fare (₹)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
              value={basePrice}
              onChangeText={setBasePrice}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Weight Multiplier (₹ per kg)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
              value={weightMultiplier}
              onChangeText={setWeightMultiplier}
              keyboardType="numeric"
            />
          </View>
        </Card>

        {/* System Flags */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary, marginBottom: 12 }]}>System Alert Flags</Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>Verify Driver Registrations Alert</Text>
              <Text style={[styles.switchSub, { color: colors.textSecondary }]}>Send push alerts when a driver applies</Text>
            </View>
            <Switch
              value={notifyOnNewUser}
              onValueChange={setNotifyOnNewUser}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFF"
            />
          </View>

          <View style={[styles.switchRow, { borderTopWidth: 0.5, borderTopColor: '#eee', paddingTop: 12, marginTop: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>Developer Debug Mode</Text>
              <Text style={[styles.switchSub, { color: colors.textSecondary }]}>Output complete console logs on api queries</Text>
            </View>
            <Switch
              value={debugLogs}
              onValueChange={setDebugLogs}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFF"
            />
          </View>
        </Card>

        <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={handleSaveSettings}>
          <Text style={styles.btnText}>Apply Configurations</Text>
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
  title: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  hint: {
    fontSize: 10,
    lineHeight: 14,
    marginBottom: 12,
  },
  formGroup: {
    marginTop: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  input: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  switchSub: {
    fontSize: 10,
    marginTop: 2,
    maxWidth: '90%',
  },
  btn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  btnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
