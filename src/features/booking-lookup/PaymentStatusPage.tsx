import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getApiErrorMessage, getCheckoutStatus } from "../../services/api";
import type { CheckoutStatusResponse } from "../../types/api";
import { clearPendingBooking, readPendingBooking } from "../../utils/pendingBooking";

const pollIntervalMs = 2_000;
const maxPollAttempts = 15;
const maxConfirmationWaitMs = 30_000;

export default function PaymentStatusPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";
  const [status, setStatus] = useState<CheckoutStatusResponse | null>(null);
  const [error, setError] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isCheckingAgain, setIsCheckingAgain] = useState(false);
  const manualCheckRef = useRef(false);
  const [booking] = useState(readPendingBooking);

  useEffect(() => {
    if (!sessionId) {
      setError("The payment session is missing. Check your booking reference or start a new search.");
      return;
    }

    const controller = new AbortController();
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const deadlineTimer = setTimeout(() => {
      if (!active) return;
      setTimedOut(true);
      setIsCheckingAgain(false);
      controller.abort();
    }, maxConfirmationWaitMs);
    const isManualCheck = manualCheckRef.current;
    manualCheckRef.current = false;
    let attempts = 0;

    async function checkPayment() {
      try {
        const latestStatus = await getCheckoutStatus(sessionId, controller.signal);
        if (!active) return;
        setStatus(latestStatus);
        setError("");

        if (latestStatus.paymentStatus === "CAPTURED" && latestStatus.reservationStatus === "CONFIRMED") {
          clearTimeout(deadlineTimer);
          setIsCheckingAgain(false);
          navigate("/booking-confirmation", {
            replace: true,
            state: { confirmation: latestStatus },
          });
          return;
        }
        if (isManualCheck) {
          setTimedOut(true);
          setIsCheckingAgain(false);
          clearTimeout(deadlineTimer);
          return;
        }
        attempts += 1;
        if (latestStatus.paymentStatus === "PENDING" && attempts < maxPollAttempts) {
          timer = setTimeout(checkPayment, pollIntervalMs);
          return;
        }
        if (latestStatus.paymentStatus === "PENDING") setTimedOut(true);
        if (latestStatus.paymentStatus === "REFUNDED") clearPendingBooking();
        if (
          latestStatus.paymentStatus === "CAPTURED" &&
          latestStatus.reservationStatus !== "CONFIRMED"
        ) {
          setError("Payment was received, but the reservation is not confirmed. Please contact the hotel with your booking reference.");
        }
        clearTimeout(deadlineTimer);
      } catch (requestError) {
        setIsCheckingAgain(false);
        if (active && !controller.signal.aborted) {
          clearTimeout(deadlineTimer);
          setError(getApiErrorMessage(requestError));
        }
      }
    }

    void checkPayment();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
      clearTimeout(deadlineTimer);
    };
  }, [navigate, sessionId, retryCount]);

  function checkAgain() {
    setError("");
    setTimedOut(false);
    setIsCheckingAgain(true);
    manualCheckRef.current = true;
    setRetryCount((count) => count + 1);
  }

  const isPaid = status?.paymentStatus === "CAPTURED" && status.reservationStatus === "CONFIRMED";
  const isFailed = status?.paymentStatus === "FAILED";
  const isRefunded = status?.paymentStatus === "REFUNDED";

  return (
    <section aria-live="polite" className="page-section container narrow-page payment-result">
      {isPaid ? (
        <div className="result-icon result-icon-success"><Check aria-hidden="true" size={28} /></div>
      ) : isFailed || isRefunded || error || timedOut ? (
        <div className="result-icon result-icon-warning"><CircleAlert aria-hidden="true" size={28} /></div>
      ) : (
        <span aria-label="Checking payment" className="loading-indicator payment-spinner" role="status" />
      )}

      <p className="eyebrow">{isPaid ? "Reservation confirmed" : "Secure checkout"}</p>
      <h1>
        {isPaid
          ? "Your stay is confirmed."
          : isFailed
            ? "We couldn’t confirm your payment."
            : isRefunded
              ? "Your payment was refunded."
            : timedOut
              ? "Your payment is still processing."
              : error
                ? "We couldn’t check your payment."
                : "Confirming your stay…"}
      </h1>
      <p>
        {isPaid
          ? "Thank you. Your payment is confirmed and your room is reserved."
          : isFailed
            ? "No successful payment was received. Your booking may remain pending for a short time."
            : isRefunded
              ? "The reservation could not be completed, and the payment has been refunded."
            : timedOut
              ? "Your payment is still processing. Check again in a moment, and avoid starting another payment while this one is pending."
              : error
                ? error
                : "We’re checking your payment with Stripe. This usually takes a few seconds."}
      </p>

      {(status?.bookingReference || booking?.bookingReference) && (
        <div className="payment-booking-summary">
          <span>Booking reference</span>
          <strong>{status?.bookingReference ?? booking?.bookingReference}</strong>
        </div>
      )}

      {!isPaid && isFailed && booking && (
        <p className="payment-retry-note">
          Your booking reference is saved for this browser session. You can try checkout again if your room hold is still active.
        </p>
      )}

      {(isPaid || isFailed || isRefunded || error || timedOut || isCheckingAgain) && (
        <div className="result-actions">
          {isPaid ? (
            <Link className="button button-dark" to="/">
              Back to the hotel <ArrowRight aria-hidden="true" size={16} />
            </Link>
          ) : isRefunded ? (
            <Link className="button button-dark" to="/rooms">
              Search for another stay <ArrowRight aria-hidden="true" size={16} />
            </Link>
          ) : (
            <>
              {isCheckingAgain && (
                <button className="button button-dark" disabled type="button">
                  Checking payment…
                </button>
              )}
              {(timedOut || (error && sessionId)) && (
                <button className="button button-dark" onClick={checkAgain} type="button">
                  Check payment status
                </button>
              )}
              {(isFailed || (!timedOut && (!error || !sessionId))) && (
                <Link className="button button-dark" to="/payment/cancelled">
                  Review payment options <ArrowRight aria-hidden="true" size={16} />
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
