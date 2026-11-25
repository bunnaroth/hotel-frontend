import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BookingPage from "../src/features/booking/BookingPage";
import type { AvailableRoom, PageResponse, ReservationResponse } from "../src/types/api";
import {
  createCheckoutSession,
  createReservation,
  searchAvailability,
} from "../src/services/api";

vi.mock("../src/services/api", () => ({
  createCheckoutSession: vi.fn(),
  createReservation: vi.fn(),
  getApiErrorMessage: () => "Checkout unavailable.",
  searchAvailability: vi.fn(),
}));

const availableRooms: AvailableRoom[] = [
  {
    roomId: 10,
    roomTypeId: 1,
    roomTypeCode: "STD",
    roomTypeName: "Standard",
    category: "PRIVATE",
    imageKey: "ROOM_PLACEHOLDER",
    maxOccupancy: 1,
    baseNightlyRate: 100,
    availableUnits: 1,
  },
  {
    roomId: 20,
    roomTypeId: 2,
    roomTypeCode: "STE",
    roomTypeName: "Suite",
    category: "PRIVATE",
    imageKey: "ROOM_PLACEHOLDER",
    maxOccupancy: 2,
    baseNightlyRate: 150,
    availableUnits: 1,
  },
];

const createdReservation: ReservationResponse = {
  id: "a1db2032-38d9-4efb-9a1f-461e2b15a400",
  bookingReference: "HTL-26-A8K92F",
  checkInDate: "2030-06-10",
  checkOutDate: "2030-06-12",
  status: "PENDING",
  expiresAt: "2030-06-10T12:15:00Z",
  guests: [
    { fullName: "Pat Guest", primary: true },
    { fullName: "Alex Guest", primary: false },
  ],
  roomIds: [10, 20],
};

function renderBookingPage(search = "roomIds=10%2C20&checkInDate=2030-06-10&checkOutDate=2030-06-12&guestCount=2") {
  return render(
    <MemoryRouter initialEntries={[`/booking?${search}`]}>
      <Routes>
        <Route element={<BookingPage />} path="/booking" />
      </Routes>
    </MemoryRouter>,
  );
}

describe("BookingPage", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.mocked(searchAvailability).mockReset();
    vi.mocked(createReservation).mockReset();
    vi.mocked(createCheckoutSession).mockReset();
    vi.mocked(searchAvailability).mockResolvedValue({
      content: availableRooms,
      totalElements: availableRooms.length,
      totalPages: 1,
      number: 0,
      size: 100,
    } satisfies PageResponse<AvailableRoom>);
    vi.mocked(createReservation).mockResolvedValue(createdReservation);
    vi.mocked(createCheckoutSession).mockRejectedValue(new Error("Checkout unavailable."));
  });

  it("submits all selected rooms after rechecking their combined capacity", async () => {
    renderBookingPage();
    await screen.findByRole("heading", { name: "Complete your reservation." });
    expect(screen.getByRole("complementary", { name: "Reservation Summary" })).toBeInTheDocument();

    const firstNames = screen.getAllByLabelText("First name");
    const lastNames = screen.getAllByLabelText("Last name");
    const emailFields = screen.getAllByLabelText("Email address");
    fireEvent.change(firstNames[0], { target: { value: "Pat" } });
    fireEvent.change(lastNames[0], { target: { value: "Guest" } });
    fireEvent.change(emailFields[0], { target: { value: "pat@example.com" } });
    fireEvent.change(firstNames[1], { target: { value: "Alex" } });
    fireEvent.change(lastNames[1], { target: { value: "Guest" } });
    fireEvent.change(emailFields[1], { target: { value: "alex@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue to payment/ }));

    await waitFor(() => {
      expect(createReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          checkInDate: "2030-06-10",
          checkOutDate: "2030-06-12",
          roomSelections: [
            { roomId: 10, quantity: 1 },
            { roomId: 20, quantity: 1 },
          ],
        }),
      );
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Checkout unavailable.");
  });

  it("shows a live room-hold message while preparing secure checkout", async () => {
    vi.mocked(createCheckoutSession).mockImplementation(() => new Promise(() => {}));
    renderBookingPage("roomIds=10&checkInDate=2030-06-10&checkOutDate=2030-06-12&guestCount=1");
    await screen.findByRole("heading", { name: "Complete your reservation." });

    fireEvent.change(screen.getByLabelText("First name"), { target: { value: "Pat" } });
    fireEvent.change(screen.getByLabelText("Last name"), { target: { value: "Guest" } });
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "pat@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue to payment/ }));

    const checkoutStatus = await screen.findByRole("status");
    expect(checkoutStatus).toHaveTextContent("Your room is on hold.");
    expect(checkoutStatus).toHaveTextContent("prepare secure payment");
  });

  it("submits and prices selected dormitory beds by quantity", async () => {
    const dormitory: AvailableRoom = {
      roomId: 30,
      roomTypeId: 3,
      roomTypeCode: "DRM-8M",
      roomTypeName: "8-Bed Mixed Dorm",
      category: "DORMITORY",
      imageKey: "DRM_8M",
      maxOccupancy: 8,
      baseNightlyRate: 8,
      availableUnits: 8,
    };
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [dormitory],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderBookingPage(
      "roomSelections=30%3A2&checkInDate=2030-06-10&checkOutDate=2030-06-12&guestCount=2",
    );
    await screen.findByRole("heading", { name: "Complete your reservation." });

    const summary = screen.getByRole("complementary", { name: "Reservation Summary" });
    expect(summary).toHaveTextContent("Check-in");
    expect(summary).toHaveTextContent("Check-out");
    expect(summary).toHaveTextContent("2 Nights");
    expect(summary).toHaveTextContent("8-Bed Mixed Dorm · 2 beds");
    expect(summary).toHaveTextContent("$32.00");

    const firstNames = screen.getAllByLabelText("First name");
    const lastNames = screen.getAllByLabelText("Last name");
    const emailFields = screen.getAllByLabelText("Email address");
    fireEvent.change(firstNames[0], { target: { value: "Pat" } });
    fireEvent.change(lastNames[0], { target: { value: "Guest" } });
    fireEvent.change(emailFields[0], { target: { value: "pat@example.com" } });
    fireEvent.change(firstNames[1], { target: { value: "Alex" } });
    fireEvent.change(lastNames[1], { target: { value: "Guest" } });
    fireEvent.change(emailFields[1], { target: { value: "alex@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue to payment/ }));

    await waitFor(() => {
      expect(createReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          roomSelections: [{ roomId: 30, quantity: 2 }],
        }),
      );
    });
  });

  it("blocks a booking when the selected rooms cannot fit the guest count", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [availableRooms[0]],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderBookingPage(
      "roomIds=10&checkInDate=2030-06-10&checkOutDate=2030-06-12&guestCount=2",
    );

    expect(
      await screen.findByText(/do not have enough capacity for your guests/),
    ).toBeInTheDocument();
    expect(createReservation).not.toHaveBeenCalled();
  });

  it("restores a pending reservation after refresh and retries payment without creating another reservation", async () => {
    const page = renderBookingPage();
    await screen.findByRole("heading", { name: "Complete your reservation." });

    const firstNames = screen.getAllByLabelText("First name");
    const lastNames = screen.getAllByLabelText("Last name");
    const emailFields = screen.getAllByLabelText("Email address");
    fireEvent.change(firstNames[0], { target: { value: "Pat" } });
    fireEvent.change(lastNames[0], { target: { value: "Guest" } });
    fireEvent.change(emailFields[0], { target: { value: "pat@example.com" } });
    fireEvent.change(firstNames[1], { target: { value: "Alex" } });
    fireEvent.change(lastNames[1], { target: { value: "Guest" } });
    fireEvent.change(emailFields[1], { target: { value: "alex@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue to payment/ }));
    await screen.findByRole("alert");

    page.unmount();
    renderBookingPage();

    expect(
      await screen.findByText("Your pending reservation is ready to resume."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry secure payment" }));

    await waitFor(() => {
      expect(createCheckoutSession).toHaveBeenCalledTimes(2);
    });
    expect(createReservation).toHaveBeenCalledTimes(1);
    expect(createCheckoutSession).toHaveBeenLastCalledWith(createdReservation.id);
  });
});
