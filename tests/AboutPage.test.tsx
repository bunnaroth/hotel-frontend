import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import AboutPage from "../src/features/hotel-info/AboutPage";

describe("AboutPage attraction carousel", () => {
  it("automatically advances to the next attraction", () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    try {
      expect(screen.getByRole("heading", { name: "Royal Palace" })).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(3000));
      expect(screen.getByRole("heading", { name: "Wat Phnom" })).toBeInTheDocument();
    } finally {
      unmount();
      vi.useRealTimers();
    }
  });

  it("brings clicked cards to the front and advances after a swipe", () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>,
    );

    const watPhnomCard = document.querySelector('[aria-label="2 of 10: Wat Phnom"]');
    expect(watPhnomCard).not.toBeNull();
    if (!watPhnomCard) throw new Error("Wat Phnom card is missing");
    fireEvent.click(watPhnomCard);
    expect(screen.getByRole("heading", { name: "Wat Phnom" })).toBeInTheDocument();

    fireEvent.pointerDown(watPhnomCard, {
      button: 0,
      clientX: 200,
      isPrimary: true,
      pointerId: 1,
      pointerType: "touch",
    });
    fireEvent.pointerMove(watPhnomCard, { clientX: 120, pointerId: 1 });
    fireEvent.pointerUp(watPhnomCard, { clientX: 120, pointerId: 1 });

    expect(screen.getByRole("heading", { name: "Phnom Penh Riverside" })).toBeInTheDocument();

    fireEvent.wheel(screen.getByRole("region", { name: "Phnom Penh attractions" }), {
      deltaX: 30,
      deltaY: 0,
    });
    expect(screen.getByRole("heading", { name: "Independence Monument" })).toBeInTheDocument();
  });
});
