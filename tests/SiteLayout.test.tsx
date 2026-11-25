import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import SiteLayout from "../src/components/layout/SiteLayout";

function renderSite(initialEntry = "/") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<SiteLayout />} path="/">
          <Route element={<p>Home content</p>} index />
          <Route element={<p>Rooms content</p>} path="rooms" />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("SiteLayout mobile navigation", () => {
  it("closes when Escape is pressed", () => {
    renderSite();
    const toggle = screen.getByRole("button", { name: "Open navigation" });

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("closes after navigating to another route", () => {
    renderSite();
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));

    fireEvent.click(screen.getByRole("link", { name: "Rooms" }));

    expect(screen.getByText("Rooms content")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("marks the room-search route so its mobile booking bar can replace the site footer", () => {
    renderSite("/rooms");

    expect(document.querySelector(".site-shell")).toHaveClass("is-room-search");
  });
});
