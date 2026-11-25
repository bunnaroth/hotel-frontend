import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BookingConfirmationPage from "../src/features/booking-lookup/BookingConfirmationPage";
import PaymentStatusPage from "../src/features/booking-lookup/PaymentStatusPage";
import type { CheckoutStatusResponse } from "../src/types/api";
import { readPendingBooking, rememberPendingBooking } from "../src/utils/pendingBooking";
import { getCheckoutStatus } from "../src/services/api";

vi.mock("../src/services/api", () => ({
  getApiErrorMessage: () => "Payment status unavailable.",
  getCheckoutStatus: vi.fn(),
}));

describe("Public booking payment confirmation", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.mocked(getCheckoutStatus).mockReset();
    vi.mocked(getCheckoutStatus).mockResolvedValue({
      reservationId: "a1db2032-38d9-4efb-9a1f-461e2b15a400",
      bookingReference: "HTL-26-A8K92F",
      reservationStatus: "CONFIRMED",
      paymentStatus: "CAPTURED",
    } satisfies CheckoutStatusResponse);
    rememberPendingBooking({
      reservationId: "a1db2032-38d9-4efb-9a1f-461e2b15a400",
      bookingReference: "HTL-26-A8K92F",
      checkInDate: "2030-06-10",
      checkOutDate: "2030-06-12",
      roomTypeName: "Standard, Suite",
      rooms: [
        {
          roomId: 10,
          roomTypeName: "Standard",
          category: "PRIVATE",
          imageKey: "PVT_SD",
          quantity: 1,
        },
        {
          roomId: 20,
          roomTypeName: "Suite",
          category: "PRIVATE",
          imageKey: "PVT_ST",
          quantity: 1,
        },
      ],
      guestCount: 2,
      totalAmount: "250.00",
      currency: "USD",
    });
  });

  it("confirms payment and directs guests to look up full reservation details", async () => {
    render(
      <MemoryRouter initialEntries={["/payment/success?session_id=cs_test_123"]}>
        <Routes>
          <Route element={<PaymentStatusPage />} path="/payment/success" />
          <Route element={<BookingConfirmationPage />} path="/booking-confirmation" />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Your stay is all set." }),
    ).toBeInTheDocument();
    expect(getCheckoutStatus).toHaveBeenCalledWith("cs_test_123", expect.any(AbortSignal));
    expect(readPendingBooking()).toMatchObject({
      bookingReference: "HTL-26-A8K92F",
      guestCount: 2,
      totalAmount: "250.00",
      currency: "USD",
    });
    expect(screen.getByText("HTL-26-A8K92F")).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Booking HTL-26-A8K92F" })).not.toBeInTheDocument();
    expect(screen.queryByText("Standard")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Look up reservation details" })).toHaveAttribute(
      "href",
      "/reservation-lookup",
    );
  });

  it("stops polling after about 30 seconds and allows a manual status check", async () => {
    vi.useFakeTimers();
    vi.mocked(getCheckoutStatus).mockResolvedValue({
      reservationId: "a1db2032-38d9-4efb-9a1f-461e2b15a400",
      bookingReference: "HTL-26-A8K92F",
      reservationStatus: "PENDING",
      paymentStatus: "PENDING",
    } satisfies CheckoutStatusResponse);

    const view = render(
      <MemoryRouter initialEntries={["/payment/success?session_id=cs_test_123"]}>
        <Routes>
          <Route element={<PaymentStatusPage />} path="/payment/success" />
          <Route element={<BookingConfirmationPage />} path="/booking-confirmation" />
        </Routes>
      </MemoryRouter>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    expect(screen.getByRole("heading", { name: "Your payment is still processing." })).toBeInTheDocument();
    expect(getCheckoutStatus).toHaveBeenCalledTimes(15);

    vi.mocked(getCheckoutStatus).mockResolvedValue({
      reservationId: "a1db2032-38d9-4efb-9a1f-461e2b15a400",
      bookingReference: "HTL-26-A8K92F",
      reservationStatus: "CONFIRMED",
      paymentStatus: "CAPTURED",
    } satisfies CheckoutStatusResponse);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Check payment status" }));
    });

    expect(screen.getByRole("heading", { name: "Your stay is all set." })).toBeInTheDocument();
    view.unmount();
    vi.useRealTimers();
  });
});