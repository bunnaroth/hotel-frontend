import axios from "axios";
import type {
  AvailableRoom,
  CheckoutSessionResponse,
  CheckoutStatusResponse,
  CreateReservationRequest,
  PageResponse,
  ProblemDetail,
  ReservationLookupChallengeResponse,
  ReservationLookupResponse,
  ReservationResponse,
} from "../types/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

export interface AvailabilityQuery {
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  roomTypeId?: number;
  page?: number;
  size?: number;
}

export async function searchAvailability(
  query: AvailabilityQuery,
  signal?: AbortSignal,
): Promise<PageResponse<AvailableRoom>> {
  const { data } = await api.get<PageResponse<AvailableRoom>>("/availability", {
    params: query,
    signal,
  });
  return data;
}

export async function createReservation(
  request: CreateReservationRequest,
): Promise<ReservationResponse> {
  const { data } = await api.post<ReservationResponse>("/reservations", request);
  return data;
}

export async function requestReservationLookupCode(
  bookingReference: string,
  email: string,
): Promise<ReservationLookupChallengeResponse> {
  const { data } = await api.post<ReservationLookupChallengeResponse>(
    "/public/reservation-lookups",
    { bookingReference, email },
  );
  return data;
}

export async function verifyReservationLookupCode(
  challengeId: string,
  code: string,
): Promise<ReservationLookupResponse> {
  const { data } = await api.post<ReservationLookupResponse>(
    `/public/reservation-lookups/${encodeURIComponent(challengeId)}/verify`,
    { code },
  );
  return data;
}

export async function createCheckoutSession(
  reservationId: string,
): Promise<CheckoutSessionResponse> {
  const { data } = await api.post<CheckoutSessionResponse>(
    `/reservations/${encodeURIComponent(reservationId)}/payments/checkout`,
    undefined,
    { timeout: 10_000 },
  );
  return data;
}

export async function getCheckoutStatus(
  sessionId: string,
  signal?: AbortSignal,
): Promise<CheckoutStatusResponse> {
  const { data } = await api.get<CheckoutStatusResponse>(
    `/payments/stripe/checkout-sessions/${encodeURIComponent(sessionId)}`,
    { signal, timeout: 10_000 },
  );
  return data;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ProblemDetail>(error)) {
    const data = error.response?.data;
    if (data?.detail) return data.detail;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
    if (error.code === "ERR_NETWORK") {
      return "We couldn’t reach the hotel booking service. Please try again shortly.";
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "Secure checkout is taking longer than expected. Your room hold is still active; please try again shortly.";
    }
    if (error.response?.status === 409) {
      return "That room is no longer available for these dates. Search again to see current availability.";
    }
  }

  return "We couldn’t complete that request. Please try again.";
}
