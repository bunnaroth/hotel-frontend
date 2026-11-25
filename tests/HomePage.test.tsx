import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import HomePage from "../src/features/home/HomePage";

describe("HomePage room showcase", () => {
  it("shows a swipeable facilities list without a scroll arrow", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(
      within(screen.getByRole("list", { name: "Facilities" })).getAllByRole("listitem"),
    ).toHaveLength(12);
    expect(document.querySelector(".amenities-scroll-cue")).not.toBeInTheDocument();
  });

  it("auto-scrolls the facilities list when its contents overflow", () => {
    const animationFrames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      animationFrames.push(callback);
      return animationFrames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal("matchMedia", () => ({ matches: false }));

    const originalOffsetLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetLeft");
    const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    Object.defineProperty(HTMLElement.prototype, "offsetLeft", {
      configurable: true,
      get() {
        const list = this.parentElement;
        return list?.classList.contains("amenities-list")
          ? Array.from(list.children).indexOf(this) * 100
          : originalOffsetLeft?.get?.call(this) ?? 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get() {
        return this.classList.contains("amenities-list")
          ? 400
          : originalClientWidth?.get?.call(this) ?? 0;
      },
    });

    const { unmount } = render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    try {
      const list = screen.getByRole("list", { name: "Facilities" });
      const initialScrollLeft = list.scrollLeft;

      act(() => animationFrames.shift()?.(100));
      act(() => animationFrames.shift()?.(150));

      expect(list.scrollLeft).toBeGreaterThan(initialScrollLeft);
    } finally {
      unmount();
      if (originalOffsetLeft) Object.defineProperty(HTMLElement.prototype, "offsetLeft", originalOffsetLeft);
      else delete (HTMLElement.prototype as Partial<HTMLElement>).offsetLeft;
      if (originalClientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", originalClientWidth);
      else delete (HTMLElement.prototype as Partial<HTMLElement>).clientWidth;
      vi.unstubAllGlobals();
    }
  });

  it("filters the static room cards by category and restores all rooms", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("article")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("img", { name: "Standard Double room" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Private" }));
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByRole("heading", { name: "Family" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "4-Bed Mixed Dorm" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dormitory" }));
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByRole("heading", { name: "4-Bed Mixed Dorm" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Standard Double" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getAllByRole("article")).toHaveLength(8);
  });

  it("shows three neighborhood highlight cards", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    const highlights = screen.getByRole("list", { name: "Neighborhood highlights" });
    expect(within(highlights).getAllByRole("listitem")).toHaveLength(3);
    expect(within(highlights).getByRole("heading", { name: "Nearby Attractions" })).toBeInTheDocument();
    expect(within(highlights).getByText("Royal Palace · Wat Phnom · Riverside")).toBeInTheDocument();
    expect(within(highlights).getByRole("heading", { name: "Prime City Location" })).toBeInTheDocument();
    expect(within(highlights).getByText("Tuk-tuks · PassApp · Grab · Airport")).toBeInTheDocument();
    expect(within(highlights).getByRole("heading", { name: "Dining & Entertainment" })).toBeInTheDocument();
    expect(within(highlights).getByText("Khmer cuisine · Cafés · Nightlife")).toBeInTheDocument();
  });
});
