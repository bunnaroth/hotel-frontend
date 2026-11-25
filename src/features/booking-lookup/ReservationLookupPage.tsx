import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, CircleAlert } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  getApiErrorMessage,
  requestReservationLookupCode,
  verifyReservationLookupCode,
} from "../../services/api";

export default function ReservationLookupPage() {
  const navigate = useNavigate();
  const [bookingReference, setBookingReference] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isRequestingCode, setIsRequestingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsRequestingCode(true);
    try {
      const response = await requestReservationLookupCode(bookingReference.trim(), email.trim());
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
      const response = await verifyReservationLookupCode(challengeId, code.trim());
      navigate("/booking-lookup", {
        replace: true,
        state: { reservation: response },
      });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsVerifyingCode(false);
    }
  }

  return (
    <section aria-labelledby="reservation-lookup-title" className="find-booking-page">
      <header className="find-booking-hero">
        <div className="container find-booking-hero-content">
          <p className="eyebrow eyebrow-light">Guest services</p>
          <h1 id="reservation-lookup-title">Find your reservation.</h1>
          <p className="find-booking-description">
            View your stay details with your booking reference and booking email. We’ll send you a secure code to verify your reservation.
          </p>
        </div>
      </header>
      <div className="container reservation-lookup find-booking-form-wrap">
        <div className="reservation-lookup-panel">
          <form className="booking-form lookup-form" onSubmit={requestCode}>
            <label className="form-field">
              <span>Booking reference</span>
              <input
                autoComplete="off"
                maxLength={24}
                onChange={(event) => {
                  setBookingReference(event.target.value);
                  setChallengeId("");
                  setCode("");
                  setMessage("");
                }}
                required
                value={bookingReference}
              />
            </label>
            <label className="form-field">
              <span>Booking email</span>
              <input
                autoComplete="email"
                maxLength={254}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setChallengeId("");
                  setCode("");
                  setMessage("");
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

          {message && <p aria-live="polite" className="notice notice-success">{message}</p>}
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
                {isVerifyingCode ? "Checking code…" : "View reservation"}
                {!isVerifyingCode && <ArrowRight aria-hidden="true" size={16} />}
              </button>
              <p className="field-hint">The code expires in 10 minutes. Check your spam folder if it doesn’t arrive.</p>
            </form>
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
