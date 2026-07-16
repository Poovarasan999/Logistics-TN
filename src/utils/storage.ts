import AsyncStorage from '@react-native-async-storage/async-storage';

// Safe wrapper for AsyncStorage in case of native linking issues during local runs
const isAsyncStorageAvailable = () => {
  try {
    return !!AsyncStorage;
  } catch {
    return false;
  }
};

// In-memory fallback if AsyncStorage is unavailable
const memoryStorage: { [key: string]: string } = {};

export const storage = {
  async getItem(key: string): Promise<string | null> {
    if (isAsyncStorageAvailable()) {
      try {
        return await AsyncStorage.getItem(key);
      } catch (e) {
        console.warn('AsyncStorage getItem error, falling back to memory:', e);
      }
    }
    return memoryStorage[key] || null;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (isAsyncStorageAvailable()) {
      try {
        await AsyncStorage.setItem(key, value);
        return;
      } catch (e) {
        console.warn('AsyncStorage setItem error, falling back to memory:', e);
      }
    }
    memoryStorage[key] = value;
  },

  async removeItem(key: string): Promise<void> {
    if (isAsyncStorageAvailable()) {
      try {
        await AsyncStorage.removeItem(key);
        return;
      } catch (e) {
        console.warn('AsyncStorage removeItem error, falling back to memory:', e);
      }
    }
    delete memoryStorage[key];
  },
};
