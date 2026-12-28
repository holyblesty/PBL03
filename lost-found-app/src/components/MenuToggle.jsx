import React, { useEffect, useState } from 'react';
import './MenuToggle.css';

// Tombol menu (hamburger) untuk layar kecil.
// Di layar laptop/PC tombol ini tersembunyi, sidebar tampil seperti biasa.
export default function MenuToggle() {
  const [open, setOpen] = useState(false);

  // Beri tanda di <body> supaya CSS tahu sidebar sedang dibuka
  useEffect(() => {
    document.body.classList.toggle('lf-menu-open', open);
    return () => document.body.classList.remove('lf-menu-open');
  }, [open]);

  // Tutup dengan tombol Esc, atau saat salah satu menu sidebar diklik
  useEffect(() => {
    const tutupDenganEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const tutupSaatMenuDiklik = (e) => {
      if (e.target.closest('.admin-container > aside a')) setOpen(false);
    };

    window.addEventListener('keydown', tutupDenganEsc);
    document.addEventListener('click', tutupSaatMenuDiklik);

    return () => {
      window.removeEventListener('keydown', tutupDenganEsc);
      document.removeEventListener('click', tutupSaatMenuDiklik);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className="lf-menu-btn"
        aria-label={open ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={open}
        onClick={() => setOpen((sebelumnya) => !sebelumnya)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {open && (
        <div
          className="lf-menu-backdrop"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}