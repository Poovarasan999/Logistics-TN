import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  StatusBar,
  Dimensions,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Button, SegmentedButtons } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import Header from '../../components/common/Header';
import { useOrderStore, OrderDetail } from '../../store/orderStore';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';
import { apiClient } from '../../api/client';

const { width } = Dimensions.get('window');

export default function TrackingScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();
  const setActiveOrder = useOrderStore((state) => state.setActiveOrder);

  // Tab State: 'consignment' or 'mobile'
  const [searchType, setSearchType] = useState<string>('consignment');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OrderDetail[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  // Fetch all orders using React Query to filter locally
  const { data: orders = [], refetch, isRefetching } = useQuery<OrderDetail[]>({
    queryKey: ['customerOrders'],
    queryFn: async () => {
      const response = await apiClient.get('/orders');
      return response.data.data;
    },
  });

  const handleSearch = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      Alert.alert('Empty Input', 'Please enter a search parameter.');
      return;
    }

    if (searchType === 'consignment') {
      // Find order by ID (prefix search)
      const found = orders.find(
        (o) => o._id.toLowerCase().includes(query)
      );

      if (found) {
        setHasSearched(true);
        setSearchResults([found]);
        // Auto navigate to details directly if exact match is found
        setActiveOrder(found);
        navigation.navigate('ShipmentDetails', { orderId: found._id });
      } else {
        setHasSearched(true);
        setSearchResults([]);
      }
    } else {
      // Find orders by Sender, Receiver, or Customer Mobile number
      const foundList = orders.filter(
        (o) =>
          o.senderMobile?.includes(query) ||
          o.receiverMobile?.includes(query) ||
          o.customer?.mobile?.includes(query)
      );

      setHasSearched(true);
      setSearchResults(foundList);
    }
  };

  const handleClear = () => {
    setSearchQuery('');
    setSearchResults([]);
    setHasSearched(false);
  };

  const getStatusDetails = (status: string) => {
    switch (status) {
      case 'created':
        return { label: 'Created', color: colors.warning, bg: 'rgba(237, 108, 2, 0.08)' };
      case 'driver_assigned':
        return { label: 'Allocated', color: colors.secondary, bg: 'rgba(0, 137, 123, 0.08)' };
      case 'in_transit':
        return { label: 'In Transit', color: colors.primary, bg: 'rgba(21, 101, 192, 0.08)' };
      case 'delivered':
        return { label: 'Delivered', color: colors.success, bg: 'rgba(46, 125, 50, 0.08)' };
      case 'cancelled':
        return { label: 'Cancelled', color: colors.error, bg: 'rgba(211, 47, 47, 0.08)' };
      default:
        return { label: status, color: colors.textSecondary, bg: colors.surfaceVariant };
    }
  };

  // Render a single shipment search result card
  const renderItem = ({ item }: { item: OrderDetail }) => {
    const statusDetails = getStatusDetails(item.status);
    const dateStr = new Date(item.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return (
      <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]} mode="outlined">
        <Card.Content>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.consignmentLabel, { color: colors.textPlaceholder }]}>CONSIGNMENT ID</Text>
              <Text style={[styles.consignmentVal, { color: colors.textPrimary }]}>
                #{item._id.toUpperCase()}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusDetails.bg }]}>
              <Text style={[styles.statusText, { color: statusDetails.color }]}>{statusDetails.label}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailsGrid}>
            <View style={styles.gridItem}>
              <Text style={[styles.gridLabel, { color: colors.textPlaceholder }]}>BOOKED DATE</Text>
              <Text style={[styles.gridVal, { color: colors.textPrimary }]}>{dateStr}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={[styles.gridLabel, { color: colors.textPlaceholder }]}>WEIGHT</Text>
              <Text style={[styles.gridVal, { color: colors.textPrimary }]}>{item.weight} kg</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={[styles.gridLabel, { color: colors.textPlaceholder }]}>FARE</Text>
              <Text style={[styles.gridVal, { color: colors.textPrimary, fontWeight: '700' }]}>₹{item.price}</Text>
            </View>
          </View>

          <Button
            mode="contained"
            style={[styles.trackBtn, { backgroundColor: colors.primary }]}
            labelStyle={styles.trackBtnLabel}
            onPress={() => {
              setActiveOrder(item);
              navigation.navigate('ShipmentDetails', { orderId: item._id });
            }}
          >
            Track Details
          </Button>
        </Card.Content>
      </Card>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Track Cargo" showBack onBackPress={() => navigation.goBack()} />

      <View style={styles.wrapper}>
        {/* Toggle search type */}
        <SegmentedButtons
          value={searchType}
          onValueChange={(val) => {
            setSearchType(val);
            handleClear();
          }}
          buttons={[
            {
              value: 'consignment',
              label: 'Consignment ID',
              icon: 'barcode-scan',
            },
            {
              value: 'mobile',
              label: 'Mobile Number',
              icon: 'phone-outline',
            },
          ]}
          style={styles.segmentedToggle}
        />

        {/* Input & Search bar */}
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MaterialCommunityIcons
            name={searchType === 'consignment' ? 'barcode' : 'cellphone'}
            size={22}
            color={colors.textSecondary}
          />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder={
              searchType === 'consignment'
                ? 'Enter 24-character Consignment ID'
                : 'Enter registered mobile number'
            }
            placeholderTextColor={colors.textPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
            keyboardType={searchType === 'consignment' ? 'default' : 'phone-pad'}
            onSubmitEditing={handleSearch}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.textPlaceholder} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.searchBtn, { backgroundColor: colors.primary }]}
            onPress={handleSearch}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="magnify" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Search Results / Lists */}
        {hasSearched ? (
          <FlatList
            data={searchResults}
            renderItem={renderItem}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onRefresh={refetch}
            refreshing={isRefetching}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="magnify-close" size={48} color={colors.textPlaceholder} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Shipments Found</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  We couldn't locate any shipments matching "{searchQuery}". Double check your input details.
                </Text>
              </View>
            }
          />
        ) : (
          <ScrollView contentContainerStyle={styles.recentPlaceholder} showsVerticalScrollIndicator={false}>
            {/* Quick references to active user shipments */}
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Your Active Shipments</Text>
            {orders.filter((o) => ['created', 'driver_assigned', 'in_transit'].includes(o.status)).length === 0 ? (
              <View style={[styles.promoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <MaterialCommunityIcons name="information-outline" size={24} color={colors.primary} />
                <Text style={[styles.promoText, { color: colors.textSecondary }]}>
                  No active transit deliveries found. Enter a mobile or ID above to query custom bookings.
                </Text>
              </View>
            ) : (
              orders
                .filter((o) => ['created', 'driver_assigned', 'in_transit'].includes(o.status))
                .slice(0, 3)
                .map((o) => (
                  <TouchableOpacity
                    key={o._id}
                    style={[styles.activeRefCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => {
                      setSearchType('consignment');
                      setSearchQuery(o._id);
                      setActiveOrder(o);
                      navigation.navigate('ShipmentDetails', { orderId: o._id });
                    }}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons name="truck-delivery-outline" size={24} color={colors.primary} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.refCardId, { color: colors.textPrimary }]}>
                        #{o._id.toUpperCase()}
                      </Text>
                      <Text style={[styles.refCardDetails, { color: colors.textSecondary }]} numberOfLines={1}>
                        To: {o.deliveryAddress.address}
                      </Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textPlaceholder} />
                  </TouchableOpacity>
                ))
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  wrapper: {
    padding: 16,
    flex: 1,
  },
  segmentedToggle: {
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    height: 52,
    paddingLeft: 14,
    marginBottom: 20,
    position: 'relative',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    paddingRight: 50,
    marginLeft: 8,
  },
  clearBtn: {
    position: 'absolute',
    right: 56,
  },
  searchBtn: {
    height: '100%',
    width: 48,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1.2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  consignmentLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  consignmentVal: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  gridItem: {
    flex: 1,
  },
  gridLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  gridVal: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  trackBtn: {
    borderRadius: 10,
    height: 42,
    justifyContent: 'center',
  },
  trackBtnLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  recentPlaceholder: {
    flexGrow: 1,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  promoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  activeRefCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderRadius: 14,
    padding: 14,
  },
  refCardId: {
    fontSize: 13,
    fontWeight: '800',
  },
  refCardDetails: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    textAlign: 'center',
    gap: 12,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
