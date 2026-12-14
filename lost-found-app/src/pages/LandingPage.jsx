import Navbar from '../components/Navbar';

function LandingPage() {
  return (
    <div className="app-canvas">
      <Navbar />

      <main className="main-content">
        <div className="landing-container">
          <section className="hero-card">
            <span className="hero-badge">🛡️ Sistem Keamanan &amp; Ketertiban Kampus</span>

            <h1 className="hero-title">Sistem Informasi Lost &amp; Found</h1>

            <p className="hero-subtitle">
              Website resmi pengelolaan barang hilang dan temuan di lingkungan kampus.
              Gunakan fasilitas ini untuk melaporkan atau mengklaim barang Anda secara
              aman dan terverifikasi.
            </p>

            <div className="hero-actions">
              <a href="/login" className="btn-primary">Masuk ke Akun</a>
              <a href="/register" className="btn-outline">Daftar Akun Civitas Kampus</a>
            </div>
          </section>

          <section className="features-grid">
            <div className="feature-card">
              <h3>📢 Laporkan Kehilangan</h3>
              <p>
                Buat laporan barang hilang secara cepat dengan rincian lokasi dan
                bukti kepemilikan.
              </p>
            </div>

            <div className="feature-card">
              <h3>📦 Penanganan oleh Pamdal</h3>
              <p>
                Setiap barang temuan dikelola dan diverifikasi ketat oleh Satuan
                Pengamanan Kampus (Security).
              </p>
            </div>

            <div className="feature-card">
              <h3>🗓️ Penjadwalan Klaim</h3>
              <p>
                Pengambilan barang di pos keamanan diatur melalui sistem
                penjadwalan terpadu.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default LandingPage;