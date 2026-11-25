import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoomsPage from "../src/features/rooms/RoomsPage";
import type { AvailableRoom, PageResponse } from "../src/types/api";
import { searchAvailability } from "../src/services/api";

vi.mock("../src/services/api", () => ({
  getApiErrorMessage: () => "Availability failed",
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
    roomId: 11,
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

function LocationDisplay() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

function renderRoomsPage() {
  render(
    <MemoryRouter
      initialEntries={[
        "/rooms?checkInDate=2030-06-10&checkOutDate=2030-06-12&guestCount=3",
      ]}
    >
      <Routes>
        <Route element={<RoomsPage />} path="/rooms" />
        <Route element={<BookingLocationDisplay />} path="/booking" />
      </Routes>
    </MemoryRouter>,
  );
}

function BookingLocationDisplay() {
  const location = useLocation();
  return (
    <>
      <LocationDisplay />
      <Link to={`/rooms${location.search}`}>Back to available rooms</Link>
    </>
  );
}

describe("RoomsPage", () => {
  beforeEach(() => {
    vi.mocked(searchAvailability).mockReset();
    vi.mocked(searchAvailability).mockResolvedValue({
      content: availableRooms,
      totalElements: availableRooms.length,
      totalPages: 1,
      number: 0,
      size: 100,
    } satisfies PageResponse<AvailableRoom>);
  });

  it("supports multi-room selections based on combined guest capacity", async () => {
    renderRoomsPage();

    await screen.findByText("2 rooms left");
    expect(vi.mocked(searchAvailability)).toHaveBeenCalledWith(
      {
        checkInDate: "2030-06-10",
        checkOutDate: "2030-06-12",
        guestCount: 1,
        page: 0,
        size: 100,
      },
      expect.any(AbortSignal),
    );

    fireEvent.click(screen.getByRole("button", { name: "Add Standard" }));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Select room quantity");
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("button", { name: "Book" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Add Standard" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    expect(screen.getByRole("button", { name: "Increase room quantity" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("button", { name: "Book" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Add Suite" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(screen.getByTestId("location")).toHaveTextContent(
      "/booking?roomSelections=10%3A1%2C11%3A1%2C20%3A1&checkInDate=2030-06-10&checkOutDate=2030-06-12&guestCount=3",
    );
  });

  it("highlights a room type when only one room remains available", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [availableRooms[2]],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderRoomsPage();

    expect(await screen.findByText("Only 1 room left")).toBeInTheDocument();
  });

  it("counts dormitory availability in beds with singular wording when needed", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [{
        ...availableRooms[2],
        category: "DORMITORY",
        maxOccupancy: 8,
        availableUnits: 8,
      }],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderRoomsPage();

    expect(await screen.findByText("8 beds left")).toBeInTheDocument();
    const addButton = await screen.findByRole("button", { name: "Add Suite" });
    fireEvent.click(addButton);
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Select bed quantity");
    expect(within(screen.getByRole("dialog")).queryByText("8-Bed Mixed Dorm")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decrease bed quantity" })).toBeDisabled();
    const increaseButton = screen.getByRole("button", { name: "Increase bed quantity" });
    for (let count = 1; count <= 8; count += 1) {
      fireEvent.click(increaseButton);
    }
    expect(increaseButton).toBeDisabled();
    expect(screen.getByLabelText("8 beds selected")).toHaveTextContent("8");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("status", { name: "8 selected" })).toBeInTheDocument();
    expect(addButton).toBeEnabled();
  });

  it("uses a safe bed count when the backend has not returned availableUnits", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [{ ...availableRooms[2], category: "DORMITORY", maxOccupancy: 8, availableUnits: undefined }],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderRoomsPage();

    expect(await screen.findByText("8 beds left")).toBeInTheDocument();
  });

  it("uses singular wording for one remaining dormitory bed", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [{ ...availableRooms[2], category: "DORMITORY", maxOccupancy: 1 }],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderRoomsPage();

    expect(await screen.findByText("Only 1 bed left")).toBeInTheDocument();
  });

  it("keeps the selected rooms in the URL so they return after navigating back", async () => {
    renderRoomsPage();
    await screen.findByText("2 rooms left");

    fireEvent.click(screen.getByRole("button", { name: "Add Standard" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Standard" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Suite" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Book" }));

    fireEvent.click(screen.getByRole("link", { name: "Back to available rooms" }));

    expect(await screen.findByRole("status", { name: "2 selected" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "1 selected" })).toBeInTheDocument();
  });

  it("shows a sticky reservation summary and removes a selected room", async () => {
    renderRoomsPage();
    await screen.findByText("2 rooms left");

    expect(screen.getByText("No Accommodations Added")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add Standard" }));
    fireEvent.click(screen.getByRole("button", { name: "Increase room quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    const summary = screen.getByRole("complementary", { name: "Reservation Summary" });
    expect(summary).toBeInTheDocument();
    expect(screen.getByText("Check-in Jun 10, 2030")).toBeInTheDocument();
    expect(screen.getByText("Check-out Jun 12, 2030")).toBeInTheDocument();
    expect(screen.getByText("2 Nights")).toBeInTheDocument();
    expect(
      within(summary).getByText("Standard"),
    ).toBeInTheDocument();
    expect(summary).toHaveTextContent("USD $200.00");

    fireEvent.click(screen.getByRole("button", { name: "Remove Standard selection 1" }));

    expect(screen.getByText("No Accommodations Added")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Standard" })).toBeEnabled();
  });

  it("shows only room types returned as available", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [availableRooms[2]],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100,
    });

    renderRoomsPage();

    expect(await screen.findByRole("heading", { name: "Suite" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Standard" })).not.toBeInTheDocument();
  });

  it("shows the sold-out message when no rooms are available", async () => {
    vi.mocked(searchAvailability).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 100,
    });

    renderRoomsPage();

    expect(
      await screen.findByRole("heading", { name: "Those dates are all booked up." }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("offers a retry when availability cannot be loaded", async () => {
    vi.mocked(searchAvailability)
      .mockRejectedValueOnce(new Error("Temporary outage"))
      .mockResolvedValueOnce({
        content: availableRooms,
        totalElements: availableRooms.length,
        totalPages: 1,
        number: 0,
        size: 100,
      });

    renderRoomsPage();
    fireEvent.click(await screen.findByRole("button", { name: "Try searching again" }));

    expect(await screen.findByText("2 rooms left")).toBeInTheDocument();
    expect(searchAvailability).toHaveBeenCalledTimes(2);
  });

  it("uses the backend room-type filter", async () => {
    vi.mocked(searchAvailability).mockImplementation(async (query) => {
      const content = query.roomTypeId
        ? availableRooms.filter((room) => room.roomTypeId === query.roomTypeId)
        : availableRooms;
      return {
        content,
        totalElements: content.length,
        totalPages: 1,
        number: 0,
        size: 100,
      };
    });

    renderRoomsPage();
    fireEvent.click(await screen.findByRole("button", {
      name: "Filter room type: All room types",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Suite", exact: true }));

    await waitFor(() => {
      expect(searchAvailability).toHaveBeenLastCalledWith(
        expect.objectContaining({ roomTypeId: 2, guestCount: 1 }),
        expect.any(AbortSignal),
      );
    });
    expect(await screen.findByRole("heading", { name: "Suite" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Standard" })).not.toBeInTheDocument();
  });
});
