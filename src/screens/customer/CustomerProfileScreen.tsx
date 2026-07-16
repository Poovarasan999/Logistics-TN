import React, { useState } from 'react';
import {
  Text,
  View,
  ScrollView,
  StyleSheet,
  Alert,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Card, Button, Avatar, Switch, Divider, IconButton, TextInput } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Header from '../../components/common/Header';
import { useAuthStore } from '../../store/authStore';
import { useUserStore, AddressBookEntry } from '../../store/userStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

const { width } = Dimensions.get('window');

export default function CustomerProfileScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const toggleTheme = useAppStore((state) => state.toggleTheme);

  const { user, login, logout } = useAuthStore();
  const { addressBook = [], addAddress, removeAddress } = useUserStore();

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditingInfo, setIsEditingInfo] = useState(false);

  // Address fields
  const [newLabel, setNewLabel] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);

  // Notification toggles
  const [notifyPush, setNotifyPush] = useState(true);
  const [notifySms, setNotifySms] = useState(true);

  // Mock Payment Methods
  const [paymentMethods, setPaymentMethods] = useState([
    { id: '1', type: 'card', name: 'Visa Ending in 8840', icon: 'credit-card-outline' },
    { id: '2', type: 'upi', name: 'UPI: mobile@okhdfc', icon: 'cellphone' },
  ]);
  const [newPaymentInput, setNewPaymentInput] = useState('');
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const handleUpdateProfile = async () => {
    if (!name.trim() || !mobile.trim()) {
      Alert.alert('Validation Error', 'Name and mobile number are required.');
      return;
    }

    setIsUpdating(true);
    try {
      const response = await apiClient.put('/auth/profile', { name, mobile });
      if (response.data && response.data.success) {
        const updatedUser = response.data.data;
        const { accessToken, refreshToken } = useAuthStore.getState();
        if (accessToken && refreshToken) {
          await login(updatedUser, accessToken, refreshToken);
        }
        setIsEditingInfo(false);
        Alert.alert('Profile Saved', 'Your profile details have been updated.');
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Update Error', error.response?.data?.message || 'Server connection failed.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddAddress = () => {
    if (!newLabel.trim() || !newAddress.trim()) {
      Alert.alert('Validation Error', 'Label and address details are required.');
      return;
    }

    const newEntry: AddressBookEntry = {
      id: Date.now().toString(),
      label: newLabel.trim(),
      address: newAddress.trim(),
      lat: 13.0827,
      lng: 80.2707,
    };

    addAddress(newEntry);
    setNewLabel('');
    setNewAddress('');
    setShowAddressForm(false);
    Alert.alert('Success', 'Address book updated.');
  };

  const handleAddPayment = () => {
    if (!newPaymentInput.trim()) return;
    const isUpi = newPaymentInput.includes('@');
    const newMethod = {
      id: Date.now().toString(),
      type: isUpi ? 'upi' : 'card',
      name: isUpi ? `UPI: ${newPaymentInput.trim()}` : newPaymentInput.trim(),
      icon: isUpi ? 'cellphone' : 'credit-card-outline',
    };
    setPaymentMethods([...paymentMethods, newMethod]);
    setNewPaymentInput('');
    setShowPaymentForm(false);
    Alert.alert('Success', 'Payment method added.');
  };

  const handleRemovePayment = (id: string) => {
    setPaymentMethods(paymentMethods.filter((p) => p.id !== id));
  };

  const handleLogout = () => {
    Alert.alert('Logout Session', 'Are you sure you want to log out of LOGISTICS PRO?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const handleShowLegal = (title: string, content: string) => {
    Alert.alert(title, content, [{ text: 'OK' }]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Profile Settings" />

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* User Card Header */}
        <Card style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content style={styles.profileHeader}>
            <Avatar.Text
              size={56}
              label={user?.name?.slice(0, 2).toUpperCase() || 'CU'}
              style={{ backgroundColor: colors.primaryContainer }}
              labelStyle={{ color: colors.primary, fontWeight: '700' }}
            />
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={[styles.userName, { color: colors.textPrimary }]}>{user?.name || 'Valued Customer'}</Text>
              <Text style={[styles.userPhone, { color: colors.textSecondary }]}>+91 {user?.mobile || 'No Mobile Linked'}</Text>
            </View>
            <IconButton
              icon={isEditingInfo ? 'close' : 'pencil-outline'}
              iconColor={colors.primary}
              size={22}
              onPress={() => setIsEditingInfo(!isEditingInfo)}
            />
          </Card.Content>

          {isEditingInfo && (
            <Card.Content style={{ paddingTop: 0, gap: 12 }}>
              <Divider style={{ marginVertical: 8 }} />
              <TextInput
                label="Full Name"
                mode="outlined"
                value={name}
                onChangeText={setName}
                style={{ backgroundColor: colors.surface }}
                textColor={colors.textPrimary}
                outlineColor={colors.outline}
                activeOutlineColor={colors.primary}
              />
              <TextInput
                label="Mobile Number"
                mode="outlined"
                value={mobile}
                onChangeText={setMobile}
                keyboardType="phone-pad"
                style={{ backgroundColor: colors.surface }}
                textColor={colors.textPrimary}
                outlineColor={colors.outline}
                activeOutlineColor={colors.primary}
              />
              <Button
                mode="contained"
                onPress={handleUpdateProfile}
                loading={isUpdating}
                disabled={isUpdating}
                style={{ backgroundColor: colors.primary, borderRadius: 10 }}
              >
                Save Changes
              </Button>
            </Card.Content>
          )}
        </Card>

        {/* Global Settings */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content style={styles.cardContent}>
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>App Preferences</Text>

            <View style={styles.settingRow}>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Dark Mode System</Text>
                <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>Toggle between light and dark UI themes.</Text>
              </View>
              <Switch value={isDark} onValueChange={toggleTheme} color={colors.primary} />
            </View>

            <Divider style={styles.settingDivider} />

            <View style={styles.settingRow}>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Push Notifications</Text>
                <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>Get real-time booking alerts.</Text>
              </View>
              <Switch value={notifyPush} onValueChange={setNotifyPush} color={colors.primary} />
            </View>

            <Divider style={styles.settingDivider} />

            <View style={styles.settingRow}>
              <View style={styles.settingTextCol}>
                <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>SMS Cargo Updates</Text>
                <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>Receive delivery updates via standard SMS.</Text>
              </View>
              <Switch value={notifySms} onValueChange={setNotifySms} color={colors.primary} />
            </View>
          </Card.Content>
        </Card>

        {/* Saved Addresses */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content style={styles.cardContent}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>Saved Addresses</Text>
              <IconButton
                icon={showAddressForm ? 'minus-circle-outline' : 'plus-circle-outline'}
                iconColor={colors.primary}
                size={20}
                onPress={() => setShowAddressForm(!showAddressForm)}
              />
            </View>

            {showAddressForm && (
              <View style={{ gap: 10, marginBottom: 14 }}>
                <TextInput
                  label="Label (e.g. Home, Office)"
                  mode="outlined"
                  value={newLabel}
                  onChangeText={setNewLabel}
                  style={{ backgroundColor: colors.surface }}
                  textColor={colors.textPrimary}
                  outlineColor={colors.outline}
                  activeOutlineColor={colors.primary}
                />
                <TextInput
                  label="Detailed Address"
                  mode="outlined"
                  value={newAddress}
                  onChangeText={setNewAddress}
                  style={{ backgroundColor: colors.surface }}
                  textColor={colors.textPrimary}
                  outlineColor={colors.outline}
                  activeOutlineColor={colors.primary}
                />
                <Button
                  mode="contained"
                  onPress={handleAddAddress}
                  style={{ backgroundColor: colors.primary, borderRadius: 10 }}
                >
                  Add Location
                </Button>
              </View>
            )}

            {addressBook.length === 0 ? (
              <Text style={[styles.emptyLabel, { color: colors.textPlaceholder }]}>No saved addresses registered yet.</Text>
            ) : (
              addressBook.map((address) => (
                <View key={address.id}>
                  <View style={styles.listItem}>
                    <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.textSecondary} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.listHeader, { color: colors.textPrimary }]}>{address.label}</Text>
                      <Text style={[styles.listSub, { color: colors.textSecondary }]}>{address.address}</Text>
                    </View>
                    <IconButton
                      icon="trash-can-outline"
                      iconColor={colors.error}
                      size={18}
                      onPress={() => removeAddress(address.id)}
                    />
                  </View>
                  <Divider style={styles.listItemDivider} />
                </View>
              ))
            )}
          </Card.Content>
        </Card>

        {/* Payment Methods */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content style={styles.cardContent}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>Payment Options</Text>
              <IconButton
                icon={showPaymentForm ? 'minus-circle-outline' : 'plus-circle-outline'}
                iconColor={colors.primary}
                size={20}
                onPress={() => setShowPaymentForm(!showPaymentForm)}
              />
            </View>

            {showPaymentForm && (
              <View style={{ gap: 10, marginBottom: 14 }}>
                <TextInput
                  label="Enter Card Name or UPI ID"
                  mode="outlined"
                  value={newPaymentInput}
                  onChangeText={setNewPaymentInput}
                  placeholder="e.g. Visa ending in 1234 or upi@bank"
                  style={{ backgroundColor: colors.surface }}
                  textColor={colors.textPrimary}
                  outlineColor={colors.outline}
                  activeOutlineColor={colors.primary}
                />
                <Button
                  mode="contained"
                  onPress={handleAddPayment}
                  style={{ backgroundColor: colors.primary, borderRadius: 10 }}
                >
                  Save Payment Option
                </Button>
              </View>
            )}

            {paymentMethods.map((p) => (
              <View key={p.id}>
                <View style={styles.listItem}>
                  <MaterialCommunityIcons name={p.icon as any} size={20} color={colors.textSecondary} />
                  <Text style={[styles.paymentName, { color: colors.textPrimary }]}>{p.name}</Text>
                  <IconButton
                    icon="close-circle-outline"
                    iconColor={colors.textPlaceholder}
                    size={18}
                    onPress={() => handleRemovePayment(p.id)}
                  />
                </View>
                <Divider style={styles.listItemDivider} />
              </View>
            ))}
          </Card.Content>
        </Card>

        {/* Info & Legal Section */}
        <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
          <Card.Content style={styles.cardContent}>
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>Help & Legal</Text>

            <TouchableOpacity
              style={styles.clickableItem}
              onPress={() =>
                handleShowLegal(
                  'Support & Help',
                  'For active cargo enquiries, reach our support desk at support@logisticpro.com or dial +91 1800 454 4455.'
                )
              }
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="help-circle-outline" size={20} color={colors.textSecondary} />
              <Text style={[styles.clickableLabel, { color: colors.textPrimary }]}>Help Center / FAQs</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textPlaceholder} />
            </TouchableOpacity>

            <Divider style={styles.settingDivider} />

            <TouchableOpacity
              style={styles.clickableItem}
              onPress={() =>
                handleShowLegal(
                  'Terms & Conditions',
                  'Deliveries are bound by standard intrastate carrier agreements, highway weight restrictions, and premium insurance liability limits.'
                )
              }
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="file-document-outline" size={20} color={colors.textSecondary} />
              <Text style={[styles.clickableLabel, { color: colors.textPrimary }]}>Terms & Conditions</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textPlaceholder} />
            </TouchableOpacity>

            <Divider style={styles.settingDivider} />

            <TouchableOpacity
              style={styles.clickableItem}
              onPress={() =>
                handleShowLegal(
                  'Privacy Policy',
                  'Your registered mobile details, pickup/delivery logs, and payment tokens are securely processed. We do not sell user data.'
                )
              }
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="shield-lock-outline" size={20} color={colors.textSecondary} />
              <Text style={[styles.clickableLabel, { color: colors.textPrimary }]}>Privacy Policy</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textPlaceholder} />
            </TouchableOpacity>
          </Card.Content>
        </Card>

        {/* Logout Action */}
        <Button
          mode="contained"
          textColor="#FFF"
          buttonColor={colors.error}
          icon="logout"
          onPress={handleLogout}
          style={styles.logoutBtn}
          labelStyle={styles.logoutLabel}
        >
          Sign Out of Account
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollBody: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  profileCard: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
  },
  userPhone: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  cardContent: {
    paddingVertical: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    marginTop: -8,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  settingTextCol: {
    flex: 1,
    paddingRight: 16,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingDesc: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 14,
  },
  settingDivider: {
    height: 1,
    marginVertical: 6,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  listHeader: {
    fontSize: 13,
    fontWeight: '700',
  },
  listSub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  listItemDivider: {
    height: 1,
    marginVertical: 4,
    opacity: 0.5,
  },
  paymentName: {
    flex: 1,
    marginLeft: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginVertical: 12,
  },
  clickableItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  clickableLabel: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  logoutBtn: {
    borderRadius: 12,
    height: 50,
    justifyContent: 'center',
    marginTop: 8,
  },
  logoutLabel: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
