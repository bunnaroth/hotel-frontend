import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import StaySearchForm from "../src/components/common/StaySearchForm";
import { addOneDay, todayDateInputValue } from "../src/utils/dates";

describe("StaySearchForm", () => {
  it("searches automatically when a valid date range is selected", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const checkInDate = todayDateInputValue();
    const checkOutDate = addOneDay(checkInDate);
    render(<StaySearchForm onSearch={onSearch} />);

    await user.click(screen.getByRole("button", { name: "Number of guests: 1 guest" }));
    await user.click(screen.getByRole("button", { name: "2 guests" }));
    expect(screen.queryByText("Check in")).not.toBeInTheDocument();
    expect(screen.queryByText("Check out")).not.toBeInTheDocument();
    expect(screen.queryByText("Guests", { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Choose number of guests" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check-in date: Select date" }));
    await user.click(screen.getByRole("button", { name: `Choose ${checkInDate}` }));
    expect(onSearch).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: `Choose ${checkOutDate}` }));
    expect(screen.queryByRole("button", { name: /Find a room/ })).not.toBeInTheDocument();

    expect(onSearch).toHaveBeenCalledWith({ checkInDate, checkOutDate, guestCount: 2 });
  });

  it("preserves the guest count from the current search while it is hidden", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const checkInDate = todayDateInputValue();
    const checkOutDate = addOneDay(checkInDate);
    render(
      <StaySearchForm
        initialValues={{ checkInDate, guestCount: 3 }}
        onSearch={onSearch}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Check-out date: Select date" }));
    await user.click(screen.getByRole("button", { name: `Choose ${checkOutDate}` }));

    expect(onSearch).toHaveBeenCalledWith({ checkInDate, checkOutDate, guestCount: 3 });
  });

  it("searches again when guest count changes for a valid date range", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const checkInDate = todayDateInputValue();
    const checkOutDate = addOneDay(checkInDate);
    render(
      <StaySearchForm
        initialValues={{ checkInDate, checkOutDate }}
        onSearch={onSearch}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Number of guests: 1 guest" }));
    await user.click(screen.getByRole("button", { name: "2 guests" }));

    expect(onSearch).toHaveBeenCalledWith({ checkInDate, checkOutDate, guestCount: 2 });
  });

  it("shows a validation message instead of searching when checkout is not later", () => {
    const onSearch = vi.fn();
    const checkInDate = todayDateInputValue();
    render(
      <StaySearchForm
        initialValues={{ checkInDate, checkOutDate: checkInDate }}
        onSearch={onSearch}
      />,
    );
    fireEvent.submit(screen.getByRole("form", { name: "Search available stays" }));

    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("later check-out date");
  });

  it("disables checkout dates on or before check-in", async () => {
    const user = userEvent.setup();
    const checkInDate = todayDateInputValue();
    render(
      <StaySearchForm
        initialValues={{ checkInDate }}
        onSearch={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Check-out date: Select date" }));

    expect(screen.getByRole("button", { name: `Choose ${checkInDate}` })).toBeDisabled();
    expect(screen.getByRole("button", { name: `Choose ${addOneDay(checkInDate)}` })).toBeEnabled();
  });

  it("closes the calendar when Escape is pressed", async () => {
    const user = userEvent.setup();
    render(<StaySearchForm onSearch={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Check-in date: Select date" }));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Choose your stay dates" })).not.toBeInTheDocument();
  });

  it("closes the guest selector when Escape is pressed", async () => {
    const user = userEvent.setup();
    render(<StaySearchForm onSearch={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Number of guests: 1 guest" }));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Choose number of guests" })).not.toBeInTheDocument();
  });
});
