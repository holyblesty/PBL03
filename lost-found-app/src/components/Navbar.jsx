function Navbar() {
  return (
    <nav className="top-navbar">
      <a href="/" className="top-navbar-brand">
        {/* TEMPAT LOGO: kalau logo sudah jadi, taruh di folder public lalu aktifkan baris di bawah */}
        {/* <img src="/logo.png" alt="Logo" className="top-navbar-logo" /> */}
        <span className="top-navbar-logo-slot"></span>

        <span className="top-navbar-title">Lost &amp; Found Kampus</span>
      </a>

      <div className="top-navbar-actions">
        <a href="/login" className="top-navbar-btn top-navbar-btn-outline">Masuk</a>
        <a href="/register" className="top-navbar-btn top-navbar-btn-dark">Daftar</a>
      </div>
    </nav>
  );
}

export default Navbar;