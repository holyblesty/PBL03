import React from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
  return (
    <header className="lf-navbar">
      <Link to="/" className="lf-navbar__brand">
        <svg
          className="lf-navbar__logo"
          width="32"
          height="32"
          viewBox="0 0 32 32"
          aria-hidden="true"
        >
          <rect width="32" height="32" rx="8" fill="#FBBF24" />
        </svg>
        <span className="lf-navbar__title">Lost &amp; Found Kampus</span>
      </Link>

      <nav className="lf-navbar__actions">
        <Link to="/login" className="lf-navbar__btn lf-navbar__btn--outline">
          Masuk
        </Link>
      </nav>
    </header>
  );
}