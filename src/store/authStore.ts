import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'customer' | 'driver' | 'admin';
  profileImage?: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  rememberMe: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  setRememberMe: (val: boolean) => void;
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  login: (user: UserProfile, accessToken: string, refreshToken: string) => Promise<void>;
  logout: () => Promise<void>;
  loadSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  rememberMe: true,
  isAuthenticated: false,
  isLoading: true,

  setRememberMe: (val) => set({ rememberMe: val }),

  setTokens: async (accessToken, refreshToken) => {
    set({ accessToken, refreshToken });
    try {
      await AsyncStorage.setItem('accessToken', accessToken);
      await AsyncStorage.setItem('refreshToken', refreshToken);
    } catch (e) {
      console.error('Failed to save tokens to AsyncStorage', e);
    }
  },

  login: async (user, accessToken, refreshToken) => {
    set({ user, accessToken, refreshToken, isAuthenticated: true, isLoading: false });
    try {
      await AsyncStorage.setItem('user', JSON.stringify(user));
      await AsyncStorage.setItem('accessToken', accessToken);
      await AsyncStorage.setItem('refreshToken', refreshToken);
    } catch (e) {
      console.error('Failed to save user session to AsyncStorage', e);
    }
  },

  logout: async () => {
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: false });
    try {
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('accessToken');
      await AsyncStorage.removeItem('refreshToken');
    } catch (e) {
      console.error('Failed to clear session from AsyncStorage', e);
    }
  },

  loadSession: async () => {
    set({ isLoading: true });
    try {
      const storedUser = await AsyncStorage.getItem('user');
      const storedAccessToken = await AsyncStorage.getItem('accessToken');
      const storedRefreshToken = await AsyncStorage.getItem('refreshToken');

      if (storedUser && storedAccessToken && storedRefreshToken) {
        set({
          user: JSON.parse(storedUser),
          accessToken: storedAccessToken,
          refreshToken: storedRefreshToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (e) {
      console.error('Failed to load user session', e);
      set({ isLoading: false });
    }
  },
}));
