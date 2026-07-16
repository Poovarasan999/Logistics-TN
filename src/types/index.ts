export type UserRole = 'customer' | 'driver' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  profileImage?: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  address: string;
  lat: number;
  lng: number;
}

export interface TimelineItem {
  status: string;
  title: string;
  description?: string;
  timestamp: string;
}

export interface DriverProof {
  image?: string;
  signature?: string;
  remarks?: string;
  timestamp?: string;
}

export interface Order {
  _id: string;
  customer: User;
  driver?: User | null;
  pickupAddress: Address;
  deliveryAddress: Address;
  packageName: string;
  packageType: 'Documents' | 'Electronics' | 'Clothing' | 'Food/Perishables' | 'Furniture' | 'Box/Parcel' | 'Other';
  weight: number;
  status: 'created' | 'driver_assigned' | 'in_transit' | 'delivered' | 'cancelled';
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
  trackingTimeline: TimelineItem[];
  driverProof?: DriverProof;
  createdAt: string;
  updatedAt: string;
}

export interface DriverProfile {
  _id: string;
  user: string;
  licenseNumber: string;
  vehicleType: 'Bike' | 'Scooter' | 'Mini Truck' | 'Cargo Van' | 'Heavy Truck';
  licensePlate: string;
  status: 'pending_approval' | 'approved' | 'suspended';
  isOnline: boolean;
  currentLocation: {
    latitude: number;
    longitude: number;
    updatedAt: string;
  };
  rating: number;
  earnings: {
    total: number;
    daily: number;
    weekly: number;
  };
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}
