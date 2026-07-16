import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle } from 'react-native';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

interface ShimmerProps {
  width?: any;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonShimmer({ width = '100%', height = 20, borderRadius = 4, style }: ShimmerProps) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceVariant,
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
}

export function ListSkeleton() {
  return (
    <View style={styles.listContainer}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.cardSkeleton}>
          <View style={styles.row}>
            <SkeletonShimmer width={50} height={50} borderRadius={25} style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <SkeletonShimmer width="60%" height={16} style={{ marginBottom: 8 }} />
              <SkeletonShimmer width="40%" height={12} />
            </View>
          </View>
          <SkeletonShimmer width="90%" height={12} style={{ marginTop: 16 }} />
          <SkeletonShimmer width="80%" height={12} style={{ marginTop: 8 }} />
        </View>
      ))}
    </View>
  );
}

export function DashboardSkeleton() {
  return (
    <View style={styles.listContainer}>
      <SkeletonShimmer width="70%" height={24} style={{ marginVertical: 12 }} />
      <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
        <SkeletonShimmer width="45%" height={80} borderRadius={12} />
        <SkeletonShimmer width="45%" height={80} borderRadius={12} />
      </View>
      <SkeletonShimmer width="100%" height={150} borderRadius={16} style={{ marginBottom: 16 }} />
      <SkeletonShimmer width="50%" height={20} style={{ marginBottom: 12 }} />
      <ListSkeleton />
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    padding: 16,
  },
  cardSkeleton: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
export default SkeletonShimmer;
