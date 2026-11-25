import { lazy, Suspense } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import SiteLayout from "./components/layout/SiteLayout";
import AboutPage from "./features/hotel-info/AboutPage";
import BookingPage from "./features/booking/BookingPage";
import PaymentCancelledPage from "./features/booking-lookup/PaymentCancelledPage";
import PaymentStatusPage from "./features/booking-lookup/PaymentStatusPage";
import HomePage from "./features/home/HomePage";
import RoomsPage from "./features/rooms/RoomsPage";

const ReservationLookupPage = lazy(() => import("./features/booking-lookup/ReservationLookupPage"));
const BookingLookupPage = lazy(() => import("./features/booking-lookup/BookingLookupPage"));
const BookingConfirmationPage = lazy(() => import("./features/booking-lookup/BookingConfirmationPage"));

function NotFoundPage() {
  return (
    <section className="page-section container narrow-page">
      <p className="eyebrow">404 · Page not found</p>
      <h1>We can’t find that page.</h1>
      <p>Try returning to the home page to plan your stay.</p>
      <Link className="button button-dark" to="/">
        Back to home
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="booking" element={<BookingPage />} />
          <Route
            path="reservation-lookup"
            element={
              <Suspense fallback={<div className="loading-state" role="status">Loading reservation lookup…</div>}>
                <ReservationLookupPage />
              </Suspense>
            }
          />
          <Route
            path="booking-lookup"
            element={
              <Suspense fallback={<div className="loading-state" role="status">Loading reservation details…</div>}>
                <BookingLookupPage />
              </Suspense>
            }
          />
          <Route
            path="booking-confirmation"
            element={
              <Suspense fallback={<div className="loading-state" role="status">Loading booking confirmation…</div>}>
                <BookingConfirmationPage />
              </Suspense>
            }
          />
          <Route path="about" element={<AboutPage />} />
          <Route path="payment/success" element={<PaymentStatusPage />} />
          <Route path="payment/cancelled" element={<PaymentCancelledPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
