import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';

export const API_BASE_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:5000'
  : 'http://localhost:5000';

const DEFAULT_API_URL = `${API_BASE_URL}/api`;

export const apiClient = axios.create({
  baseURL: DEFAULT_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Configure baseURL dynamically if user sets a custom IP in settings
AsyncStorage.getItem('CUSTOM_API_URL').then((customUrl) => {
  if (customUrl) {
    let finalUrl = customUrl;
    // Clear mismatched or outdated local hosts so simulator environments work out-of-the-box.
    const isPlatformMismatch =
      (customUrl.includes('localhost') && Platform.OS === 'android') ||
      (customUrl.includes('10.0.2.2') && Platform.OS === 'ios');

    const isObsoleteLanIp =
      customUrl.includes('192.168.') ||
      customUrl.includes('172.') ||
      (customUrl.includes('10.') && !customUrl.includes('10.0.2.2'));

    if (isPlatformMismatch || isObsoleteLanIp) {
      AsyncStorage.removeItem('CUSTOM_API_URL');
      finalUrl = DEFAULT_API_URL;
      console.log(`[API Client] Cleared outdated or mismatched custom URL: ${customUrl}. Resetting to dynamic default: ${finalUrl}`);
    }
    apiClient.defaults.baseURL = finalUrl;
    console.log(`[API Client] Configured with custom URL: ${finalUrl}`);
  } else {
    console.log(`[API Client] Configured with default URL: ${DEFAULT_API_URL}`);
  }
});

// Request Interceptor: Attach access token
apiClient.interceptors.request.use(
  async (config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Auto refresh token on 401 Unauthorized
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Guard against infinite retry loops
    if (!error.response || error.response.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { refreshToken: storedRefreshToken, setTokens, logout } = useAuthStore.getState();
      if (!storedRefreshToken) {
        throw new Error('No refresh token available');
      }

      // Call refresh endpoint directly using a clean Axios request (to avoid parent interceptors)
      const refreshResponse = await axios.post(`${apiClient.defaults.baseURL}/auth/refresh-token`, {
        refreshToken: storedRefreshToken,
      });

      if (refreshResponse.data && refreshResponse.data.success) {
        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = refreshResponse.data.data;
        
        await setTokens(newAccessToken, newRefreshToken);
        processQueue(null, newAccessToken);
        
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } else {
        throw new Error('Refresh token exchange failed');
      }
    } catch (refreshError) {
      processQueue(refreshError, null);
      // Clear auth store session on complete refresh failure
      useAuthStore.getState().logout();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
