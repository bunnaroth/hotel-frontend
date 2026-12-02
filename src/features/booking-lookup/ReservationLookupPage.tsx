import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, BedDouble, CalendarDays, CircleAlert, CircleCheck, CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import {
  getApiErrorMessage,
  requestReservationLookupCode,
  verifyReservationLookupCode,
} from "../../services/api";
import type { ReservationLookupResponse } from "../../types/api";
import { formatDate } from "../../utils/dates";
import { getRoomImageUrl } from "../../utils/roomImages";

const reservationStatusLabels: Record<ReservationLookupResponse["status"], string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CHECKED_IN: "Checked in",
  CHECKED_OUT: "Checked out",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

const paymentStatusLabels = {
  PENDING: "Pending",
  AUTHORIZED: "Authorized",
  CAPTURED: "Paid",
  REFUNDED: "Refunded",
  FAILED: "Failed",
} as const;

export default function ReservationLookupPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reservations, setReservations] = useState<ReservationLookupResponse[] | null>(null);
  const [isRequestingCode, setIsRequestingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setReservations(null);
    setCode("");
    setIsRequestingCode(true);
    try {
      const response = await requestReservationLookupCode(email.trim());
      setChallengeId(response.challengeId);
      setMessage(response.message);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsRequestingCode(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeId) return;
    setError("");
    setIsVerifyingCode(true);
    try {
      const response = await verifyReservationLookupCode(challengeId, email.trim(), code.trim());
      setReservations(response);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsVerifyingCode(false);
    }
  }

  function resetLookup() {
    setChallengeId("");
    setCode("");
    setMessage("");
    setError("");
    setReservations(null);
  }

  return (
    <section aria-labelledby="reservation-lookup-title" className="find-booking-page">
      <header className="find-booking-hero">
        <div className="container find-booking-hero-content">
          <p className="eyebrow eyebrow-light">Guest services</p>
          <h1 id="reservation-lookup-title">Find your reservations.</h1>
          <p className="find-booking-description">
            Enter the email address used for your bookings. We’ll send one secure code to view all reservations associated with it.
          </p>
        </div>
      </header>
      <div className="container reservation-lookup find-booking-form-wrap">
        <div className="reservation-lookup-panel">
          <form className="booking-form lookup-form" onSubmit={requestCode}>
            <label className="form-field">
              <span>Booking email</span>
              <input
                autoComplete="email"
                maxLength={254}
                onChange={(event) => {
                  setEmail(event.target.value);
                  resetLookup();
                }}
                required
                type="email"
                value={email}
              />
            </label>
            <button className="hero-discover hero-discover-light" disabled={isRequestingCode} type="submit">
              {isRequestingCode ? "Sending code…" : challengeId ? "Send another code" : "Email me a code"}
            </button>
          </form>

          {message && (
            <div aria-live="polite" className="notice notice-success lookup-success-notice" role="status">
              <CircleCheck aria-hidden="true" size={19} />
              <p>{message}</p>
            </div>
          )}
          {error && (
            <div aria-live="polite" className="notice notice-error" role="alert">
              <CircleAlert aria-hidden="true" size={18} />
              <p>{error}</p>
            </div>
          )}

          {challengeId && (
            <form className="booking-form lookup-form lookup-code-form" onSubmit={verifyCode}>
              <label className="form-field">
                <span>Eight-digit verification code</span>
                <input
                  autoComplete="one-time-code"
                  autoFocus
                  inputMode="numeric"
                  maxLength={8}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                  pattern="[0-9]{8}"
                  required
                  value={code}
                />
              </label>
              <button className="button button-dark" disabled={isVerifyingCode} type="submit">
                {isVerifyingCode ? "Checking code…" : "View reservations"}
                {!isVerifyingCode && <ArrowRight aria-hidden="true" size={16} />}
              </button>
            </form>
          )}

          {reservations && (
            <section aria-live="polite" aria-labelledby="verified-reservations-title" className="verified-reservations">
              <h2 id="verified-reservations-title">
                {reservations.length === 0 ? "No reservations found." : "Your reservations"}
              </h2>
              {reservations.map((reservation) => {
                const paymentStatusLabel = reservation.paymentStatus
                  ? paymentStatusLabels[reservation.paymentStatus]
                  : "Not started";
                return (
                  <article
                    aria-label={`Reservation ${reservation.bookingReference}`}
                    className="booking-lookup-card-dialog"
                    key={reservation.bookingReference}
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

                    <section className="booking-lookup-card-rooms">
                      <h3><BedDouble aria-hidden="true" size={19} /> Rooms and beds</h3>
                      {reservation.rooms.length > 0 ? (
                        <ul>
                          {reservation.rooms.map((room) => (
                            <li className="booking-lookup-room-card" key={room.roomTypeCode}>
                              <img alt="" loading="lazy" src={getRoomImageUrl(room.imageKey)} />
                              <div>
                                <h4>{room.roomTypeName}</h4>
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
                );
              })}
            </section>
          )}
        </div>
        <aside aria-labelledby="find-booking-new-stay-title" className="find-booking-new-stay">
          <div>
            <h2 id="find-booking-new-stay-title">Don't have a reservation yet?</h2>
            <p>Explore our rooms and find the perfect stay.</p>
          </div>
          <Link className="button find-booking-new-stay-link" to="/rooms">
            Book your stay <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </aside>
      </div>
    </section>
  );
}
