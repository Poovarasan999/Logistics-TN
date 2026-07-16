import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path, Circle } from 'react-native-svg';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { themeColors } from '../../theme/colors';

export default function SplashScreen({ navigation }: any) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const { isAuthenticated, user } = useAuthStore();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);
  const translateY = useSharedValue(20);

  useEffect(() => {
    // Logo entrance animation
    opacity.value = withTiming(1, { duration: 1000 });
    scale.value = withSpring(1, { damping: 15, stiffness: 100 });
    translateY.value = withSpring(0, { damping: 15, stiffness: 100 });

    // Automatically navigate after 2.5 seconds
    const timer = setTimeout(() => {
      if (isAuthenticated && user) {
        if (user.role === 'customer') {
          navigation.replace('CustomerStack');
        } else if (user.role === 'driver') {
          navigation.replace('DriverStack');
        } else if (user.role === 'admin') {
          navigation.replace('AdminStack');
        } else {
          navigation.replace('LanguageSelect');
        }
      } else {
        navigation.replace('LanguageSelect');
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { translateY: translateY.value }
    ],
  }));

  return (
    <View style={[styles.container, { backgroundColor: '#FFFFFF' }]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
        translucent={false}
      />
      
      <Animated.View style={[styles.content, animatedStyle]}>
        {/* LOGISTICS TN logo badge */}
        <View style={styles.logoOutline}>
          <Svg width={110} height={110} viewBox="0 0 100 100">
            {/* Outer Circular Ring */}
            <Circle cx="50" cy="50" r="45" fill="none" stroke="#1565C0" strokeWidth="4.5" />
            
            {/* Cargo Box */}
            <Path
              d="M 43,29 L 87,29 C 87.5,29 88,29.5 88,30 L 88,60 C 88,60.5 87.5,61 87,61 L 43,61 Z"
              fill="#1565C0"
            />
            
            {/* Cabin & Chassis Frame */}
            <Path
              d="M 12,55 L 18,55 L 18,61 C 18,61.5 18.5,62 19,62 L 87,62 C 87.5,62 88,61.5 88,61 L 88,58 L 86,58 C 86,52 80,48 80,48 L 74,48 L 74,61 H 41 L 41,33 H 28 C 27,33 26.2,33.5 25.8,34.4 L 21.5,45 L 14.5,47 C 13,47.5 13,49 13,50 L 13,55 H 11 Z"
              fill="#1565C0"
            />
            
            {/* Cabin Window (White cutout) */}
            <Path d="M 28,36 L 38,36 L 38,45 L 24.5,45 Z" fill="#FFFFFF" />
            
            {/* Headlight (White dot) */}
            <Circle cx="15.5" cy="51" r="2" fill="#FFFFFF" />
            
            {/* Left Wheel Well and Wheel */}
            <Circle cx="27" cy="61" r="11" fill="#FFFFFF" />
            <Circle cx="27" cy="61" r="8" fill="#1565C0" />
            <Circle cx="27" cy="61" r="4" fill="#FFFFFF" />
            
            {/* Right Wheel Well and Wheel */}
            <Circle cx="73" cy="61" r="11" fill="#FFFFFF" />
            <Circle cx="73" cy="61" r="8" fill="#1565C0" />
            <Circle cx="73" cy="61" r="4" fill="#FFFFFF" />
          </Svg>
        </View>

        {/* Brand details */}
        <Text style={[styles.title, { color: '#0F172A' }]}>LOGISTICS TN</Text>
        <Text style={[styles.subtitle, { color: '#64748B' }]}>ENTERPRISE SUITE</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoOutline: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3.5,
    borderColor: '#1565C0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 10,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 4,
    marginTop: 8,
  },
});
