import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { SiteFooter, SiteHeader } from "./SiteLayoutParts";

export default function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (!location.hash) return;

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <div className={`site-shell${location.pathname === "/rooms" ? " is-room-search" : ""}`}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader
        menuOpen={menuOpen}
        onMenuClose={() => setMenuOpen(false)}
        onMenuToggle={() => setMenuOpen((open) => !open)}
      />
      <main id="main-content">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
