export type UserRole = "MESS" | "NGO" | "DELIVERY";

export type FoodStatus =
  | "AVAILABLE"
  | "CLAIMED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "EXPIRED";

export type DeliveryStatus =
  | "ASSIGNED"
  | "ARRIVED_PICKUP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "ARRIVED_DROP"
  | "DELIVERED";

export interface RiderLocationDTO {
  deliveryId: string;
  riderId: string | null;
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  timestamp: string;
  updatedAt: string;
}

export type DietaryTag = "Veg" | "Vegan" | "Jain";

export const SUPPLIER_TYPES = [
  "Mess",
  "Canteen",
  "Restaurant",
  "Cafe",
  "Banquet Kitchen",
  "Corporate Dining",
  "Other Bulk Kitchen",
] as const;

export type SupplierType = (typeof SUPPLIER_TYPES)[number];

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  organizationName: string;
  supplierType: string | null;
  location: string;
  zone: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  vehicleInfo: string | null;
}

export interface DeliveryDTO {
  id: string;
  foodListingId: string;
  riderId: string | null;
  pickupMode: string;
  status: DeliveryStatus;
  qrVerified: boolean;
  verificationMethod: string | null;
  pickupOtp: string | null;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  dropoffLatitude: number | null;
  dropoffLongitude: number | null;
  dropoffLocation: string;
  dropoffOrgName: string;
  routeDistanceKm: number;
  etaMinutes: number;
  assignedAt: string;
  arrivedPickupAt: string | null;
  pickedUpAt: string | null;
  arrivedDropAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  riderLocation?: RiderLocationDTO | null;
  rider?: {
    id: string;
    name: string;
    phone: string;
    organizationName: string;
    vehicleInfo: string | null;
  } | null;
}

export interface FoodListingDTO {
  id: string;
  title: string;
  description: string | null;
  servings: number;
  estimatedKg: number;
  dietaryTag: DietaryTag | string;
  allergenNotes: string | null;
  messName: string;
  supplierType: string;
  pickupLocation: string;
  zone: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number;
  imageUrl: string | null;
  pickupQrToken: string;
  qrVerifiedAt: string | null;
  preparedAt: string;
  shelfLifeMinutes: number;
  expiresAt: string;
  status: FoodStatus;
  claimNotes: string | null;
  impactMealsLogged: number | null;
  impactNotes: string | null;
  createdAt: string;
  claimedAt: string | null;
  messId: string;
  claimedByNgoId: string | null;
  claimedByNgo?: {
    id: string;
    name: string;
    organizationName: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
    phone: string;
  } | null;
  delivery?: DeliveryDTO | null;
}

export interface MapNgoHubDTO {
  id: string;
  organizationName: string;
  location: string;
  zone: string;
  latitude: number;
  longitude: number;
  phone: string;
}

export interface ImpactStatsDTO {
  totalMealsRescued: number;
  totalKgSaved: number;
  activeListingsCount: number;
  inTransitCount: number;
  partnerOrgsCount: number;
  avgRescueMinutes: number;
}

export const DEMO_ACCOUNTS: Record<
  Lowercase<UserRole>,
  {
    email: string;
    password: string;
    role: UserRole;
    label: string;
    organization: string;
    dashboardPath: string;
    loginPath: string;
  }
> = {
  mess: {
    email: "mess@annapurna.edu",
    password: "annapurna123",
    role: "MESS",
    label: "Bulk Supplier",
    organization: "Hostel-4 Annapurna Mess",
    dashboardPath: "/dashboard/mess",
    loginPath: "/login/mess",
  },
  ngo: {
    email: "ngo@annapurna.edu",
    password: "annapurna123",
    role: "NGO",
    label: "Partner NGO",
    organization: "Asha Deep Community Kitchen",
    dashboardPath: "/dashboard/ngo",
    loginPath: "/login/ngo",
  },
  delivery: {
    email: "rider@annapurna.edu",
    password: "annapurna123",
    role: "DELIVERY",
    label: "Delivery Partner",
    organization: "GreenWheel Campus Fleet",
    dashboardPath: "/dashboard/delivery",
    loginPath: "/login/delivery",
  },
};
