
import { z } from "zod";
import { ArrowRight, BedDouble, CalendarDays, Check, CircleAlert, CreditCard } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { formatDate } from "../../utils/dates";
import { getRoomImageUrl } from "../../utils/roomImages";

const paymentStatuses = ["PENDING", "AUTHORIZED", "CAPTURED", "REFUNDED", "FAILED"] as const;
const reservationStatusLabels = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  CHECKED_OUT: "Checked out",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
} as const;
const paymentStatusLabels = {
  PENDING: "Pending",
  AUTHORIZED: "Authorized",
  CAPTURED: "Paid",
  REFUNDED: "Refunded",
  FAILED: "Failed",
} as const;
const lookupStateSchema = z.object({
  reservation: z.object({
    bookingReference: z.string().min(1),
    checkInDate: z.iso.date(),
    checkOutDate: z.iso.date(),
    status: z.enum(["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW"]),
    rooms: z.array(z.object({
      roomTypeCode: z.string(),
      roomTypeName: z.string(),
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
    })),
    paymentStatus: z.enum(paymentStatuses).nullable(),
  }),
});

export default function BookingLookupPage() {
  const { state } = useLocation();
  const parsedState = lookupStateSchema.safeParse(state);

  if (!parsedState.success) {
    return (
      <section
        aria-labelledby="booking-lookup-title"
        className="page-section container narrow-page reservation-lookup booking-lookup-page"
      >
        <div className="reservation-lookup-panel booking-lookup-panel">
          <div className="result-icon result-icon-warning">
            <CircleAlert aria-hidden="true" size={28} />
          </div>
          <p className="eyebrow">Guest services</p>
          <h1 id="booking-lookup-title">No reservation details yet.</h1>
          <p className="booking-lookup-intro">
            Verify the code sent to the email address on your booking to view your reservation.
          </p>
          <div className="result-actions">
            <Link className="button button-dark" to="/reservation-lookup">
              Find a reservation <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link className="text-link" to="/">Return home</Link>
          </div>
        </div>
      </section>
    );
  }

  const { reservation } = parsedState.data;
  const paymentStatusLabel = reservation.paymentStatus
    ? paymentStatusLabels[reservation.paymentStatus]
    : "Not started";

  return (
    <section
      aria-labelledby="booking-lookup-title"
      aria-live="polite"
      className="page-section container booking-lookup-page"
    >
      <header className="booking-lookup-page-heading">
        <div className="result-icon result-icon-success">
          <Check aria-hidden="true" size={28} />
        </div>
        <p className="eyebrow">Verification complete</p>
        <h1 id="booking-lookup-title">Your reservation details.</h1>
        <p className="booking-lookup-intro">
          Review your stay, rooms, and payment status.
        </p>
      </header>

      <article
        aria-label={`Reservation ${reservation.bookingReference}`}
        className="booking-lookup-card-dialog"
      >
        <header className="booking-lookup-card-header">
          <div>
            <span>Booking reference</span>
            <strong>{reservation.bookingReference}</strong>
          </div>
          <span className={`booking-lookup-status is-${reservation.status.toLowerCase().replaceAll("_", "-")}`}>
            {reservationStatusLabels[reservation.status]}
          </span>
        </header>

        <dl className="booking-lookup-card-dates">
          <div>
            <dt><CalendarDays aria-hidden="true" size={16} /> Check-in</dt>
            <dd><time dateTime={reservation.checkInDate}>{formatDate(reservation.checkInDate)}</time></dd>
          </div>
          <div>
            <dt><CalendarDays aria-hidden="true" size={16} /> Check-out</dt>
            <dd><time dateTime={reservation.checkOutDate}>{formatDate(reservation.checkOutDate)}</time></dd>
          </div>
        </dl>

        <section aria-labelledby="booking-lookup-rooms-title" className="booking-lookup-card-rooms">
          <h2 id="booking-lookup-rooms-title">
            <BedDouble aria-hidden="true" size={19} /> Rooms and beds
          </h2>
          {reservation.rooms.length > 0 ? (
            <ul>
              {reservation.rooms.map((room) => (
                <li className="booking-lookup-room-card" key={room.roomTypeCode}>
                  <img alt="" loading="lazy" src={getRoomImageUrl(room.imageKey)} />
                  <div>
                    <h3>{room.roomTypeName}</h3>
                    <p>
                      <BedDouble aria-hidden="true" size={15} />
                      {room.category === "DORMITORY"
                        ? `${room.quantity} ${room.quantity === 1 ? "bed" : "beds"}`
                        : `${room.quantity} ${room.quantity === 1 ? "room" : "rooms"}`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="booking-lookup-unavailable">Room details are not available.</p>
          )}
        </section>

        <div className={`booking-lookup-payment is-${reservation.paymentStatus?.toLowerCase() ?? "not-started"}`}>
          <CreditCard aria-hidden="true" size={20} />
          <div>
            <span>Payment status</span>
            <strong>{paymentStatusLabel}</strong>
          </div>
        </div>
      </article>

      <div className="result-actions">
        <Link className="button button-dark" to="/reservation-lookup">
          Look up another reservation <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link className="text-link" to="/">Return home</Link>
      </div>
    </section>
  );
}
