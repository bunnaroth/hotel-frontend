import { useState } from "react";
import { ArrowRight, CircleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { createCheckoutSession, getApiErrorMessage } from "../../services/api";
import { readPendingBooking } from "../../utils/pendingBooking";

export default function PaymentCancelledPage() {
  const [booking] = useState(readPendingBooking);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [error, setError] = useState("");

  async function retryPayment() {
    if (!booking) return;
    setError("");
    setIsStartingCheckout(true);
    try {
      const checkout = await createCheckoutSession(booking.reservationId);
      window.location.assign(checkout.checkoutUrl);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsStartingCheckout(false);
    }
  }

  return (
    <section className="page-section container narrow-page payment-result">
      <div className="result-icon result-icon-warning">
        <CircleAlert aria-hidden="true" size={28} />
      </div>
      <p className="eyebrow">Checkout canceled</p>
      <h1>Your checkout wasn’t completed.</h1>
      <p>
        {booking
          ? "Your reservation may still be pending, but the room is held only temporarily. If you think you completed payment, contact the hotel before trying again."
          : "We couldn’t find saved booking details in this browser session. Search rooms to start a new reservation."}
      </p>

      {booking && (
        <div className="payment-booking-summary">
          <span>Booking reference</span>
          <strong>{booking.bookingReference}</strong>
          <span>{booking.roomTypeName}</span>
        </div>
      )}

      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <div className="result-actions">
        {booking ? (
          <button
            className="button button-dark"
            disabled={isStartingCheckout}
            onClick={retryPayment}
            type="button"
          >
            {isStartingCheckout ? "Opening secure checkout…" : "Try payment again"}
            {!isStartingCheckout && <ArrowRight aria-hidden="true" size={16} />}
          </button>
        ) : (
          <Link className="button button-dark" to="/rooms">
            Search rooms <ArrowRight aria-hidden="true" size={16} />
          </Link>
        )}
        <Link className="text-link" to="/">
          Return home
        </Link>
      </div>
    </section>
  );
}
