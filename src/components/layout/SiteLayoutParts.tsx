import { Menu, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

interface SiteHeaderProps {
  menuOpen: boolean;
  onMenuClose: () => void;
  onMenuToggle: () => void;
}

export function SiteHeader({ menuOpen, onMenuClose, onMenuToggle }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link aria-label="Hotel home" className="brand" to="/">
          <span className="brand-mark">H</span>
          <span className="brand-copy">
            <strong>HOTEL</strong>
            <small>A PLACE TO PAUSE</small>
          </span>
        </Link>

        <button
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          className="mobile-menu-toggle"
          onClick={onMenuToggle}
          type="button"
        >
          <span className="sr-only">{menuOpen ? "Close navigation" : "Open navigation"}</span>
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <nav aria-label="Main navigation" className={menuOpen ? "site-nav is-open" : "site-nav"} id="site-navigation">
          <NavLink onClick={onMenuClose} to="/rooms">
            Rooms
          </NavLink>
          <NavLink onClick={onMenuClose} to="/about">
            The hotel
          </NavLink>
          <NavLink onClick={onMenuClose} to="/reservation-lookup">
            Find booking
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-col footer-brand-col">
          <Link aria-label="Hotel home" className="footer-brand" to="/">
            HOTEL
          </Link>
          <span>© {new Date().getFullYear()} Hotel. All rights reserved.</span>
        </div>
        <div className="footer-col">
          <h4>Explore</h4>
          <ul>
            <li><Link to="/rooms">Rooms</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>About</h4>
          <ul>
            <li><Link to="/about">The hotel</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>Guest services</h4>
          <ul>
            <li><Link to="/reservation-lookup">Find booking</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
