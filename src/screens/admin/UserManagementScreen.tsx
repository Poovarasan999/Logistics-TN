import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Switch,
  Alert,
} from 'react-native';
import Header from '../../components/common/Header';
import Card from '../../components/common/Card';
import { useUserStore } from '../../store/userStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

export default function UserManagementScreen() {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const { driversList, setDriversList } = useUserStore();
  const [activeSegment, setActiveSegment] = useState<'drivers' | 'customers'>('drivers');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);

  const fetchUsers = async () => {
    try {
      // 1. Fetch drivers list
      const driversRes = await apiClient.get('/admin/drivers');
      if (driversRes.data && driversRes.data.success) {
        setDriversList(driversRes.data.data);
      }

      // 2. Fetch customers list
      const customersRes = await apiClient.get('/admin/customers');
      if (customersRes.data && customersRes.data.success) {
        setCustomers(customersRes.data.data);
      }
    } catch (err: any) {
      console.error('[User Management] Failed to load list:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchUsers();
  };

  const handleToggleUserActive = async (userId: string, isCurrentlyActive: boolean) => {
    try {
      const response = await apiClient.post('/admin/toggle-user-active', {
        userId,
        isActive: !isCurrentlyActive,
      });

      if (response.data && response.data.success) {
        Alert.alert('Status Updated', 'User active status changed successfully.');
        
        // Update states locally
        if (activeSegment === 'customers') {
          setCustomers(customers.map((c) => (c._id === userId ? { ...c, isActive: !isCurrentlyActive } : c)));
        } else {
          // Drivers list contains populated user object
          setDriversList(
            driversList.map((d) => {
              if (d.user?._id === userId) {
                return { ...d, user: { ...d.user, isActive: !isCurrentlyActive } };
              }
              return d;
            })
          );
        }
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Error', err.response?.data?.message || 'Failed to toggle user status.');
    }
  };

  const filterList = (list: any[]) => {
    if (!searchQuery.trim()) return list;
    const query = searchQuery.toLowerCase();
    return list.filter((item) => {
      const name = item.name || item.user?.name || '';
      const email = item.email || item.user?.email || '';
      return name.toLowerCase().includes(query) || email.toLowerCase().includes(query);
    });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Manage Users" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Manage Users" />

      {/* Segment Selector tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.surfaceVariant }]}>
        <TouchableOpacity
          style={[styles.tab, activeSegment === 'drivers' && { backgroundColor: colors.surface }]}
          onPress={() => setActiveSegment('drivers')}
        >
          <Text style={[styles.tabText, { color: activeSegment === 'drivers' ? colors.primary : colors.textSecondary }]}>
            Drivers ({driversList.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeSegment === 'customers' && { backgroundColor: colors.surface }]}
          onPress={() => setActiveSegment('customers')}
        >
          <Text style={[styles.tabText, { color: activeSegment === 'customers' ? colors.primary : colors.textSecondary }]}>
            Customers ({customers.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Input bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Search by name or email address..."
          placeholderTextColor={colors.textPlaceholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {activeSegment === 'drivers' ? (
          filterList(driversList).map((item) => (
            <Card key={item._id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userName, { color: colors.textPrimary }]}>{item.user?.name || 'Driver'}</Text>
                  <Text style={[styles.userMeta, { color: colors.textSecondary }]}>Email: {item.user?.email}</Text>
                  <Text style={[styles.userMeta, { color: colors.textSecondary }]}>Rating: ★ {item.rating.toFixed(1)}</Text>
                  <Text style={[styles.userMeta, { color: colors.textSecondary }]}>License: {item.licensePlate}</Text>
                </View>
                <View style={styles.actionBlock}>
                  <Text style={[styles.statusLabel, { color: colors.textSecondary, marginBottom: 4 }]}>
                    {item.user?.isActive ? 'ACTIVE' : 'SUSPENDED'}
                  </Text>
                  <Switch
                    value={item.user?.isActive}
                    onValueChange={() => handleToggleUserActive(item.user?._id, !!item.user?.isActive)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#FFF"
                  />
                </View>
              </View>
            </Card>
          ))
        ) : (
          filterList(customers).map((item) => (
            <Card key={item._id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userName, { color: colors.textPrimary }]}>{item.name}</Text>
                  <Text style={[styles.userMeta, { color: colors.textSecondary }]}>Email: {item.email}</Text>
                  <Text style={[styles.userMeta, { color: colors.textSecondary }]}>Phone: {item.mobile}</Text>
                </View>
                <View style={styles.actionBlock}>
                  <Text style={[styles.statusLabel, { color: colors.textSecondary, marginBottom: 4 }]}>
                    {item.isActive ? 'ACTIVE' : 'BANNED'}
                  </Text>
                  <Switch
                    value={item.isActive}
                    onValueChange={() => handleToggleUserActive(item._id, item.isActive)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#FFF"
                  />
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
  },
  scrollContainer: {
    padding: 16,
  },
  card: {
    padding: 14,
    marginVertical: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  userMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  actionBlock: {
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 9,
    fontWeight: 'bold',
  },
});
