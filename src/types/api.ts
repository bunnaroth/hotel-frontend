export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export type RoomImageKey =
  | "ROOM_PLACEHOLDER"
  | "PVT_SD"
  | "PVT_ST"
  | "PVT_DLX"
  | "PVT_FAM"
  | "DRM_4M"
  | "DRM_6M"
  | "DRM_6F"
  | "DRM_8M";

export interface AvailableRoom {
  roomId: number;
  roomTypeId: number;
  roomTypeCode: string;
  roomTypeName: string;
  category: "PRIVATE" | "DORMITORY";
  imageKey: RoomImageKey;
  maxOccupancy: number;
  baseNightlyRate: string | number;
  availableUnits?: number;
}

export interface GuestRequest {
  firstName: string;
  lastName: string;
  email: string | null;
  phoneNumber: string | null;
}

export interface CreateReservationRequest {
  checkInDate: string;
  checkOutDate: string;
  primaryGuest: GuestRequest;
  additionalGuests: GuestRequest[];
  roomSelections: RoomSelection[];
}

export interface RoomSelection {
  roomId: number;
  quantity: number;
}

export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";

export interface ReservationResponse {
  id: string;
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  status: ReservationStatus;
  expiresAt: string;
  guests: Array<{ fullName: string; primary: boolean }>;
  roomIds: number[];
}

export interface CheckoutSessionResponse {
  reservationId: string;
  bookingReference: string;
  sessionId: string;
  checkoutUrl: string;
  amount: string | number;
  currency: string;
  expiresAt: string;
}

export interface CheckoutStatusResponse {
  reservationId: string;
  bookingReference: string;
  reservationStatus: ReservationStatus;
  paymentStatus: "PENDING" | "AUTHORIZED" | "CAPTURED" | "REFUNDED" | "FAILED";
}

export interface ReservationLookupChallengeResponse {
  challengeId: string;
  message: string;
}

export interface ReservationLookupResponse {
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  status: ReservationStatus;
  rooms: ReservationLookupRoom[];
  paymentStatus: ReservationPaymentStatus | null;
}

export type ReservationPaymentStatus = "PENDING" | "AUTHORIZED" | "CAPTURED" | "REFUNDED" | "FAILED";

export interface ReservationLookupRoom {
  roomTypeCode: string;
  roomTypeName: string;
  category: AvailableRoom["category"];
  imageKey: RoomImageKey;
  quantity: number;
}

export interface PendingBooking {
  reservationId: string;
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  roomTypeName: string;
  roomSelections?: RoomSelection[];
  roomIds?: number[];
  rooms?: PendingBookingRoom[];
  guestCount?: number;
  totalAmount?: string | number;
  currency?: string;
}

export interface PendingBookingRoom {
  roomId: number;
  roomTypeName: string;
  category: AvailableRoom["category"];
  imageKey: RoomImageKey;
  quantity: number;
}

export interface ProblemDetail {
  detail?: string;
  title?: string;
  message?: string;
}
