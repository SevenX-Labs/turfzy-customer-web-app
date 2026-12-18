export type UserProfile = { id: string; authId?: string; username: string; name: string; email: string; phone?: string; dob?: string; gender?: string; avatarUrl?: string | null; avatar?: string | null; profilePicture?: string | null; profileImage?: string | null; updatedAt?: string; city?: string | null; currentCity?: string | null; state?: string | null; pincode?: string | null; preferredSport?: string | null; address?: string | null };
export type Turf = {
  id: string;
  name: string;
  city?: string;
  address?: string;
  pincode?: string;
  turfSize?: string;
  sportsType?: string;
  images?: string[];
  entranceUrl?: string;
  groundDayUrl?: string;
  groundNightUrl?: string;
  videoUrl?: string | null;
  rating?: number;
  reviewCount?: number;
  dayPrice?: number;
  nightPrice?: number;
  weekdayDayPrice?: number;
  weekdayNightPrice?: number;
  weekendDayPrice?: number;
  weekendNightPrice?: number;
  amenities?: string[];
  description?: string;
  openTime?: string;
  closeTime?: string;
  floodLights?: boolean;
  parking?: boolean;
  washroom?: boolean;
  changingRoom?: boolean;
  drinkingWater?: boolean;
  seatingArea?: boolean;
  cafeteria?: boolean;
  paymentPreferences?: string[];
  minSlotDurationMins?: number;
  bookingApprovalType?: string;
  cancellationAllowedBeforeHours?: number;
  cancellationRefundPercentage?: number;
  owner?: {
    name: string;
    contactNumber: string;
  };
  rules?: string[];
  customerReviews?: {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  }[];
};
export type BookingStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
export type PaymentType = "FULL_ONLINE" | "HALF_ONLINE_HALF_CASH" | "FULL_CASH";
export type Booking = { id: string; displayId: string; turfId?: string; bookingDate: string; startTime: string; endTime: string; durationMins?: number; bookingStatus: BookingStatus; paymentStatus: PaymentStatus; paymentType?: PaymentType; amount: number; depositAmount?: number; amountToPay: number; remainingAmount?: number; groundCharge?: number; platformFee?: number; remainingAtTurf?: number; onlinePayable?: number; advanceAmount?: number; checkInPin?: string | null; qrCode?: string | null; turf?: Turf };
export type Notification = { id: string; title: string; body: string; type?: string; isRead: boolean; createdAt: string; data?: any };


export type SlotPricing = {
  startTime: string;
  endTime: string;
  basePrice: number;
  finalPrice: number;
  surgeMultiplier: number;
  badge: string | null;
  isWaitlistAvailable: boolean;
  waitlistCount: number;
};

export type ActiveWaitlistClaim = {
  waitlistId: string;
  turfId: string;
  turfName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  basePrice: number;
  expiresAt: string;
  remainingSeconds: number;
};

export type AvailabilityData = {
  openTime: string;
  closeTime: string;
  minBookableTime?: string | null;
  clusterOccupancyPercent?: number;
  bookedSlots: { startTime: string; endTime: string; isExpired?: boolean }[];
  slotPricing?: SlotPricing[];
  pricing: {
    dayPrice: number;
    nightPrice: number;
    nightStartsAt: string;
    isWeekend: boolean;
  };
};
