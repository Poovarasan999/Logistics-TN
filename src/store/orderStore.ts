import { create } from 'zustand';

export interface OrderDetail {
  _id: string;
  customer: {
    _id: string;
    name: string;
    email: string;
    mobile: string;
  };
  driver?: {
    _id: string;
    name: string;
    email: string;
    mobile: string;
  } | null;
  pickupAddress: { address: string; lat: number; lng: number };
  deliveryAddress: { address: string; lat: number; lng: number };
  packageName: string;
  packageType: string;
  weight: number;
  status: 'created' | 'driver_assigned' | 'picked_up' | 'in_transit' | 'delivered' | 'cancelled';
  deliveryInstructions?: string;
  price: number;
  paymentMethod: 'cod' | 'upi' | 'card';
  paymentStatus: 'pending' | 'paid' | 'failed';
  senderName?: string;
  senderMobile?: string;
  receiverName?: string;
  receiverMobile?: string;
  vehicleType?: string;
  insurance?: boolean;
  trackingTimeline: Array<{
    status: string;
    title: string;
    description: string;
    timestamp: string;
    _id?: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface DriverStats {
  earnings: { total: number; daily: number; weekly: number };
  rating: number;
  totalDeliveries: number;
  activeDeliveries: number;
  isOnline: boolean;
}

interface OrderState {
  orders: OrderDetail[];
  availableOrders: OrderDetail[];
  activeOrder: OrderDetail | null;
  driverStats: DriverStats | null;
  setOrders: (orders: OrderDetail[]) => void;
  setAvailableOrders: (orders: OrderDetail[]) => void;
  setActiveOrder: (order: OrderDetail | null) => void;
  setDriverStats: (stats: DriverStats | null) => void;
  addOrder: (order: OrderDetail) => void;
  updateOrderStatusInList: (orderId: string, status: string, trackingTimelineEntry?: any) => void;
}

export const useOrderStore = create<OrderState>((set) => ({
  orders: [],
  availableOrders: [],
  activeOrder: null,
  driverStats: null,

  setOrders: (orders) => set({ orders }),
  setAvailableOrders: (availableOrders) => set({ availableOrders }),
  setActiveOrder: (activeOrder) => set({ activeOrder }),
  setDriverStats: (driverStats) => set({ driverStats }),

  addOrder: (order) => set((state) => ({ orders: [order, ...state.orders] })),

  updateOrderStatusInList: (orderId, status, trackingTimelineEntry) =>
    set((state) => {
      const updatedOrders = state.orders.map((o) => {
        if (o._id === orderId) {
          const updatedTimeline = trackingTimelineEntry
            ? [...o.trackingTimeline, trackingTimelineEntry]
            : o.trackingTimeline;
          return {
            ...o,
            status: status as any,
            trackingTimeline: updatedTimeline,
            paymentStatus: status === 'delivered' ? 'paid' : o.paymentStatus,
          };
        }
        return o;
      });

      let updatedActive = state.activeOrder;
      if (state.activeOrder && state.activeOrder._id === orderId) {
        const updatedTimeline = trackingTimelineEntry
          ? [...state.activeOrder.trackingTimeline, trackingTimelineEntry]
          : state.activeOrder.trackingTimeline;
        updatedActive = {
          ...state.activeOrder,
          status: status as any,
          trackingTimeline: updatedTimeline,
          paymentStatus: status === 'delivered' ? 'paid' : state.activeOrder.paymentStatus,
        };
      }

      return {
        orders: updatedOrders,
        activeOrder: updatedActive,
      };
    }),
}));
