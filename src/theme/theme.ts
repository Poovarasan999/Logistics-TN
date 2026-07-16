import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const LightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#4F46E5', // Indigo 600
    onPrimary: '#FFFFFF',
    primaryContainer: '#E0E7FF',
    onPrimaryContainer: '#312E81',
    background: '#F8FAFC', // Slate 50
    surface: '#FFFFFF',
    onSurface: '#0F172A',
    surfaceVariant: '#F1F5F9',
    onSurfaceVariant: '#475569',
    outline: '#CBD5E1',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
    info: '#3B82F6',
  },
  roundness: 12,
};

export const DarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#818CF8', // Indigo 400
    onPrimary: '#0F172A',
    primaryContainer: '#312E81',
    onPrimaryContainer: '#E0E7FF',
    background: '#0F172A', // Slate 900
    surface: '#1E293B', // Slate 800
    onSurface: '#F8FAFC',
    surfaceVariant: '#334155', // Slate 700
    onSurfaceVariant: '#94A3B8',
    outline: '#475569',
    error: '#F87171',
    success: '#34D399',
    warning: '#FBBF24',
    info: '#60A5FA',
  },
  roundness: 12,
};

export type AppThemeType = typeof LightTheme;
export const CustomColors = {
  accent: '#10B981',
  indigo: '#4F46E5',
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate800: '#1E293B',
  slate900: '#0F172A',
};
