import { create } from 'zustand';

interface AppState {
  theme: 'light' | 'dark';
  isOffline: boolean;
  activeDialog: string | null;
  language: 'en' | 'ta';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setOffline: (isOffline: boolean) => void;
  showDialog: (dialogName: string) => void;
  hideDialog: () => void;
  setLanguage: (lang: 'en' | 'ta') => void;
}

export const useAppStore = create<AppState>((set) => ({
  theme: 'light', // Premium Light mode default
  isOffline: false,
  activeDialog: null,
  language: 'en',

  setTheme: (theme) => set({ theme }),

  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

  setOffline: (isOffline) => set({ isOffline }),

  showDialog: (dialogName) => set({ activeDialog: dialogName }),

  hideDialog: () => set({ activeDialog: null }),

  setLanguage: (language) => set({ language }),
}));
