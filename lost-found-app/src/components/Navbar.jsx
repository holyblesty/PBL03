import React from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
  return (
    <header className="lf-navbar">
      <Link to="/" className="lf-navbar__brand">
        <img src="/logo-icon.png" alt="" className="lf-navbar__logo-img" />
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