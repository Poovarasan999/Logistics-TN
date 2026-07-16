export const themeColors = {
  light: {
    primary: '#1565C0', // Enterprise Blue
    primaryContainer: '#E3F2FD',
    secondary: '#00897B', // Teal
    background: '#F8FAFC', // Slate-50
    surface: '#FFFFFF',
    surfaceVariant: '#F1F5F9', // Slate-100
    border: '#E2E8F0', // Slate-200
    textPrimary: '#0F172A', // Slate-900
    textSecondary: '#475569', // Slate-600
    textPlaceholder: '#94A3B8', // Slate-400
    error: '#D32F2F', // Success/error theme alignment
    success: '#2E7D32',
    warning: '#ED6C02',
    card: '#FFFFFF',
    elevation1: 'rgba(0, 0, 0, 0.04)',
    elevation2: 'rgba(0, 0, 0, 0.06)',
    outline: '#CBD5E1', // Slate-300
  },
  dark: {
    primary: '#90CAF9', // Enterprise Light Blue
    primaryContainer: '#0D47A1',
    secondary: '#4DB6AC',
    background: '#0F172A', // Slate-900
    surface: '#1E293B', // Slate-800
    surfaceVariant: '#334155', // Slate-700
    border: '#475569', // Slate-600
    textPrimary: '#F8FAFC', // Slate-50
    textSecondary: '#94A3B8', // Slate-400
    textPlaceholder: '#64748B', // Slate-500
    error: '#EF5350',
    success: '#81C784',
    warning: '#FFB74D',
    card: '#1E293B',
    elevation1: 'rgba(0, 0, 0, 0.3)',
    elevation2: 'rgba(0, 0, 0, 0.45)',
    outline: '#475569', // Slate-600
  },
};

export type ThemeType = 'light' | 'dark';
