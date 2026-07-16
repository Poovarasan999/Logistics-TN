export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH_TOKEN: '/auth/refresh-token',
    PROFILE: '/auth/profile',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    SEND_OTP: '/auth/send-otp',
    VERIFY_OTP: '/auth/verify-otp',
  },
  ORDERS: {
    BASE: '/orders',
    STATUS: '/orders/status',
    DRIVER_STATS: '/orders/driver/stats',
    DRIVER_TOGGLE: '/orders/driver/toggle-status',
    AVAILABLE: '/orders/available',
    ACCEPT: '/orders/accept',
    REVIEWS: '/orders/reviews',
    ASSIGN: '/orders/assign',
  },
  ADMIN: {
    ANALYTICS: '/admin/analytics',
    APPROVE_DRIVER: '/admin/approve-driver',
    DRIVERS: '/admin/drivers',
    TOGGLE_USER_ACTIVE: '/admin/toggle-user-active',
  },
} as const;
