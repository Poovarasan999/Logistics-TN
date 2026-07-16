import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

const vehicleTypes = ['Bike', 'Scooter', 'Mini Truck', 'Cargo Van', 'Heavy Truck'];

export default function DriverProfileScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { user, login } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [vehicleType, setVehicleType] = useState('Bike');
  const [licensePlate, setLicensePlate] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [rating, setRating] = useState(5.0);

  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    // Fetch detailed profile details (includes Driver schema details)
    const fetchProfile = async () => {
      setIsLoading(true);
      try {
        const response = await apiClient.get('/auth/profile');
        if (response.data && response.data.success) {
          const { user: userProfile, driver: driverProfile } = response.data.data;
          setName(userProfile.name);
          setMobile(userProfile.mobile);
          if (driverProfile) {
            setVehicleType(driverProfile.vehicleType || 'Bike');
            setLicensePlate(driverProfile.licensePlate || '');
            setLicenseNumber(driverProfile.licenseNumber || '');
            setRating(driverProfile.rating || 5.0);
          }
        }
      } catch (err: any) {
        console.error('Failed to load driver profile details', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleUpdate = async () => {
    if (!name.trim() || !mobile.trim() || !licensePlate.trim()) {
      Alert.alert('Validation Error', 'Please fill in name, mobile, and vehicle license plate.');
      return;
    }

    setIsUpdating(true);
    try {
      const response = await apiClient.put('/auth/profile', {
        name,
        mobile,
        vehicleType,
        licensePlate,
      });

      if (response.data && response.data.success) {
        const updatedUser = response.data.data;
        const { accessToken, refreshToken } = useAuthStore.getState();
        if (accessToken && refreshToken) {
          await login(updatedUser, accessToken, refreshToken);
        }
        Alert.alert('Profile Saved', 'Your driver credentials and details have been updated.');
      } else {
        Alert.alert('Error', response.data.message || 'Profile save failed.');
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err.response?.data?.message || 'Server connection failed.');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Driver Portal" />
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Rating Metrics Card */}
        <Card style={styles.metricsCard}>
          <Text style={[styles.metricsLabel, { color: colors.textSecondary }]}>YOUR QUALITY RATING</Text>
          <Text style={[styles.metricsValue, { color: colors.textPrimary }]}>★ {rating.toFixed(1)} / 5.0</Text>
          <Text style={[styles.metricsHint, { color: colors.textSecondary }]}>Maintain above 4.5 to stay active</Text>
        </Card>

        {/* Basic Fields Card */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Driver Information</Text>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Full Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Contact Phone</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
              value={mobile}
              onChangeText={setMobile}
              keyboardType="phone-pad"
            />
          </View>
        </Card>

        {/* Vehicle Fields Card */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Vehicle Registry</Text>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Registered License Number</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPlaceholder }]}
              value={licenseNumber}
              editable={false}
            />
          </View>

          {/* Vehicle Type Selector */}
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Vehicle Segment</Text>
            <View style={styles.badgeContainer}>
              {vehicleTypes.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.badge,
                    { borderColor: colors.border, backgroundColor: vehicleType === t ? colors.primary : colors.surfaceVariant },
                  ]}
                  onPress={() => setVehicleType(t)}
                >
                  <Text style={{ color: vehicleType === t ? '#FFF' : colors.textSecondary, fontSize: 11, fontWeight: 'bold' }}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>License Plate Number</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceVariant, borderColor: colors.border, color: colors.textPrimary }]}
              value={licensePlate}
              onChangeText={setLicensePlate}
              autoCapitalize="characters"
            />
          </View>
        </Card>

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={handleUpdate}
          disabled={isUpdating}
          activeOpacity={0.8}
        >
          {isUpdating ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.saveBtnText}>Save Portal Profile</Text>}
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsCard: {
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 16,
  },
  metricsLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  metricsValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginVertical: 6,
  },
  metricsHint: {
    fontSize: 11,
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 14,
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
  badgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginRight: 6,
    marginBottom: 6,
  },
  saveBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
