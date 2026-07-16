import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuthStore } from '../../store/authStore';
import { useAppStore } from '../../store/appStore';
import { useNotificationStore } from '../../store/notificationStore';
import { themeColors } from '../../theme/colors';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  onBackPress?: () => void;
}

export default function Header({ title, showBack = false, onBackPress }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useAppStore();
  const { unreadCount } = useNotificationStore();
  const colors = theme === 'dark' ? themeColors.dark : themeColors.light;
  const insets = useSafeAreaInsets();

  const statusBarHeight = Platform.OS === 'ios'
    ? Math.max(insets?.top || 0, 44)
    : Math.max(insets?.top || 0, StatusBar.currentHeight || 24);

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderBottomColor: colors.border, paddingTop: statusBarHeight, height: 60 + statusBarHeight }]}>
      <View style={styles.leftSection}>
        {showBack && onBackPress && (
          <TouchableOpacity onPress={onBackPress} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.primary} />
          </TouchableOpacity>
        )}
        <View style={{ marginLeft: showBack ? 8 : 0 }}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          {user && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {user.name} ({user.role.toUpperCase()})
            </Text>
          )}
        </View>
      </View>

      <View style={styles.rightSection}>
        {/* Dark/Light mode toggle */}
        <TouchableOpacity
          onPress={toggleTheme}
          style={[styles.iconButton, { backgroundColor: colors.surfaceVariant }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons
            name={theme === 'dark' ? 'weather-sunny' : 'weather-night'}
            size={18}
            color={colors.textPrimary}
          />
        </TouchableOpacity>

        {/* Notifications badge */}
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: colors.surfaceVariant }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="bell-outline" size={18} color={colors.textPrimary} />
          {unreadCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.error }]}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          onPress={logout}
          style={[styles.iconButton, { backgroundColor: colors.primaryContainer }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="logout" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    paddingRight: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: 'bold',
  },
});
