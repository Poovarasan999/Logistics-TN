import { create } from 'zustand';

export interface NotificationItem {
  _id: string;
  recipient: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

interface NotificationState {
  notifications: NotificationItem[];
  unreadCount: number;
  setNotifications: (items: NotificationItem[]) => void;
  addNotification: (item: NotificationItem) => void;
  markAsRead: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,

  setNotifications: (notifications) => {
    const unreadCount = notifications.filter((n) => !n.read).length;
    set({ notifications, unreadCount });
  },

  addNotification: (item) =>
    set((state) => {
      const updated = [item, ...state.notifications];
      return {
        notifications: updated,
        unreadCount: state.unreadCount + (item.read ? 0 : 1),
      };
    }),

  markAsRead: (id) =>
    set((state) => {
      let isChanged = false;
      const updated = state.notifications.map((n) => {
        if (n._id === id && !n.read) {
          isChanged = true;
          return { ...n, read: true };
        }
        return n;
      });

      return {
        notifications: updated,
        unreadCount: isChanged ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      };
    }),

  clearAll: () => set({ notifications: [], unreadCount: 0 }),
}));
