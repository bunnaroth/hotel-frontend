import { z } from "zod";
import type { PendingBooking } from "../types/api";

const storageKey = "hotel.pending-booking";
const pendingBookingSchema = z.object({
  reservationId: z.string().uuid(),
  bookingReference: z.string().min(1),
  checkInDate: z.iso.date(),
  checkOutDate: z.iso.date(),
  roomTypeName: z.string().min(1),
  roomSelections: z.array(z.object({
    roomId: z.number().int().positive(),
    quantity: z.number().int().positive(),
  })).optional(),
  roomIds: z.array(z.number().int().positive()).optional(),
  rooms: z.array(z.object({
    roomId: z.number().int().positive(),
    roomTypeName: z.string().min(1),
    category: z.enum(["PRIVATE", "DORMITORY"]),
    imageKey: z.enum([
      "ROOM_PLACEHOLDER",
      "PVT_SD",
      "PVT_ST",
      "PVT_DLX",
      "PVT_FAM",
      "DRM_4M",
      "DRM_6M",
      "DRM_6F",
      "DRM_8M",
    ]),
    quantity: z.number().int().positive(),
  })).optional(),
  guestCount: z.number().int().positive().optional(),
  totalAmount: z.union([z.string(), z.number().finite()]).optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
});

export function rememberPendingBooking(booking: PendingBooking): void {
  window.sessionStorage.setItem(storageKey, JSON.stringify(booking));
}

export function readPendingBooking(): PendingBooking | null {
  const savedBooking = window.sessionStorage.getItem(storageKey);
  if (!savedBooking) return null;

  let value: unknown;
  try {
    value = JSON.parse(savedBooking);
  } catch {
    window.sessionStorage.removeItem(storageKey);
    return null;
  }

  const parsed = pendingBookingSchema.safeParse(value);
  if (!parsed.success) {
    window.sessionStorage.removeItem(storageKey);
    return null;
  }
  return parsed.data;
}

export function clearPendingBooking(): void {
  window.sessionStorage.removeItem(storageKey);
}
