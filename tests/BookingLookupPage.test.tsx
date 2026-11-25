import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BookingLookupPage from "../src/features/booking-lookup/BookingLookupPage";
import ReservationLookupPage from "../src/features/booking-lookup/ReservationLookupPage";
import {
  requestReservationLookupCode,
  verifyReservationLookupCode,
} from "../src/services/api";

vi.mock("../src/services/api", () => ({
  getApiErrorMessage: () => "Lookup failed.",
  requestReservationLookupCode: vi.fn(),
  verifyReservationLookupCode: vi.fn(),
}));

describe("BookingLookupPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requestReservationLookupCode).mockResolvedValue({
      challengeId: "challenge-123",
      message: "Verification code has been sent.",
    });
    vi.mocked(verifyReservationLookupCode).mockResolvedValue({
      bookingReference: "HTL-26-A8K92F",
      checkInDate: "2030-06-10",
      checkOutDate: "2030-06-12",
      status: "CONFIRMED",
      rooms: [
        {
          roomTypeCode: "STD",
          roomTypeName: "Standard",
          category: "PRIVATE",
          imageKey: "PVT_SD",
          quantity: 2,
        },
        {
          roomTypeCode: "DRM4",
          roomTypeName: "Four-bed dormitory",
          category: "DORMITORY",
          imageKey: "DRM_4M",
          quantity: 2,
        },
      ],
      paymentStatus: "CAPTURED",
    });
  });

  it("navigates to reservation details after the verification code is accepted", async () => {
    render(
      <MemoryRouter initialEntries={["/reservation-lookup"]}>
        <Routes>
          <Route element={<ReservationLookupPage />} path="/reservation-lookup" />
          <Route element={<BookingLookupPage />} path="/booking-lookup" />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Booking reference"), {
      target: { value: "HTL-26-A8K92F" },
    });
    fireEvent.change(screen.getByLabelText("Booking email"), {
      target: { value: "guest@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Email me a code" }));
    fireEvent.change(await screen.findByLabelText("Eight-digit verification code"), {
      target: { value: "12345678" },
    });
    fireEvent.click(screen.getByRole("button", { name: "View reservation" }));

    expect(await screen.findByRole("heading", { name: "Your reservation details." })).toBeInTheDocument();
    expect(verifyReservationLookupCode).toHaveBeenCalledWith("challenge-123", "12345678");
    expect(screen.getByText("HTL-26-A8K92F")).toBeInTheDocument();
    expect(screen.getByText("Jun 10, 2030")).toBeInTheDocument();
    expect(screen.getByText("Standard")).toBeInTheDocument();
    expect(screen.getByText("2 rooms")).toBeInTheDocument();
    expect(screen.getByText("Four-bed dormitory")).toBeInTheDocument();
    expect(screen.getByText("2 beds")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
  });

  it("offers room browsing to guests who do not have a reservation", () => {
    render(
      <MemoryRouter initialEntries={["/reservation-lookup"]}>
        <Routes>
          <Route element={<ReservationLookupPage />} path="/reservation-lookup" />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Don't have a reservation yet?" })).toBeInTheDocument();
    expect(screen.getByText("Explore our rooms and find the perfect stay.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Book your stay" })).toHaveAttribute("href", "/rooms");
  });

  it("offers a route back to lookup when opened without verified reservation state", () => {
    render(
      <MemoryRouter initialEntries={["/booking-lookup"]}>
        <Routes>
          <Route element={<BookingLookupPage />} path="/booking-lookup" />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "No reservation details yet." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find a reservation" })).toHaveAttribute(
      "href",
      "/reservation-lookup",
    );
  });
});
