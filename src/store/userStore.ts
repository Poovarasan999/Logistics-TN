import { create } from 'zustand';

export interface AddressBookEntry {
  id: string;
  label: string; // e.g. Home, Office, Warehouse
  address: string;
  lat: number;
  lng: number;
}

interface UserState {
  addressBook: AddressBookEntry[];
  driversList: any[];
  isLoading: boolean;
  addAddress: (entry: AddressBookEntry) => void;
  removeAddress: (id: string) => void;
  setAddressBook: (entries: AddressBookEntry[]) => void;
  setDriversList: (drivers: any[]) => void;
}

export const useUserStore = create<UserState>((set) => ({
  addressBook: [
    { id: '1', label: 'Warehouse A', address: '12 Logistics Way, Sector 5, Industrial Area', lat: 28.5355, lng: 77.3910 },
    { id: '2', label: 'Corporate HQ', address: '98 Sky Tower, Phase II, Tech Park', lat: 28.6139, lng: 77.2090 },
  ],
  driversList: [],
  isLoading: false,

  addAddress: (entry) =>
    set((state) => ({ addressBook: [...state.addressBook, entry] })),

  removeAddress: (id) =>
    set((state) => ({
      addressBook: state.addressBook.filter((addr) => addr.id !== id),
    })),

  setAddressBook: (entries) => set({ addressBook: entries }),
  setDriversList: (drivers) => set({ driversList: drivers }),
}));
