import { z } from "zod";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const confirmationStateSchema = z.object({
  confirmation: z.object({
    bookingReference: z.string().min(1),
    reservationStatus: z.literal("CONFIRMED"),
    paymentStatus: z.literal("CAPTURED"),
  }),
});

export default function BookingConfirmationPage() {
  const location = useLocation();
  const parsedState = confirmationStateSchema.safeParse(location.state);

  if (!parsedState.success) {
    return (
      <section aria-labelledby="booking-confirmation-title" className="page-section container narrow-page booking-confirmation">
        <div className="result-icon result-icon-warning">
          <CircleAlert aria-hidden="true" size={28} />
        </div>
        <p className="eyebrow">Payment confirmation</p>
        <h1 id="booking-confirmation-title">Confirmation details are unavailable.</h1>
        <p className="booking-confirmation-lead">
          We can’t verify this booking confirmation from this page. Check your payment return page or look up your reservation.
        </p>
        <div className="result-actions">
          <Link className="button button-dark" to="/reservation-lookup">
            Find a reservation <ArrowRight aria-hidden="true" size={16} />
          </Link>
          <Link className="text-link" to="/">Return home</Link>
        </div>
      </section>
    );
  }

  const confirmation = parsedState.data.confirmation;

  return (
    <section
      aria-labelledby="booking-confirmation-title"
      aria-live="polite"
      className="page-section container booking-confirmation"
    >
      <header className="booking-confirmation-heading">
        <div className="result-icon result-icon-success">
          <Check aria-hidden="true" size={28} />
        </div>
        <p className="eyebrow">Booking confirmed</p>
        <h1 id="booking-confirmation-title">Your stay is all set.</h1>
        <p className="booking-confirmation-lead">
          Your payment was successful. Use your booking reference to securely look up your reservation details.
        </p>
      </header>

      <p className="booking-confirmation-reference">
        Booking reference: <strong>{confirmation.bookingReference}</strong>
      </p>

      <div className="result-actions">
        <Link className="button button-dark" to="/reservation-lookup">
          Look up reservation details <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link className="text-link" to="/">Return home</Link>
      </div>
    </section>
  );
}
