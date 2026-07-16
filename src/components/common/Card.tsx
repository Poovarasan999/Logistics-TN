import React from 'react';
import { StyleSheet, View, TouchableOpacity, ViewStyle } from 'react-native';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

interface CardProps {
  children: React.ReactNode;
  style?: any;
  onPress?: () => void;
}

export default function Card({ children, style, onPress }: CardProps) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      shadowColor: isDark ? '#000000' : '#64748B',
    },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity style={cardStyle} onPress={onPress} activeOpacity={0.9}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginVertical: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
});
