const NAV_LINKS = [
  { tab: "dashboard", label: "Katalog Barang", number: "01" },
  { tab: "laporan", label: "Buat Laporan", number: "02" },
  { tab: "riwayat-laporan", label: "Riwayat Laporan", number: "03" },
];

const POS_PAMDAL = [
  "Pos Utama (Dekat Gerbang Masuk)",
  "Gedung Utama",
  "Gedung TA",
];

export default function UserFooter({ onNavigate }) {
  return (
    <footer className="user-footer">
      <div className="user-footer__glow"></div>

      <div className="user-footer__inner">
        {/* BRAND */}
        <div className="user-footer__brand">
          <div className="user-footer__brand-top">
            <div className="user-footer__logo">
              <img src="/logo-icon.png" alt="Logo Lost & Found" style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
            </div>
            <div>
              <p className="user-footer__name">Siap PBL</p>
              <span className="user-footer__tagline">
                LOST & FOUND CAMPUS SYSTEM
              </span>
            </div>
          </div>

          <p className="user-footer__desc">
            Platform informasi kehilangan dan penemuan barang di lingkungan
            kampus. Membantu civitas menemukan kembali barangnya dengan lebih
            mudah, cepat, dan terorganisir.
          </p>

          <div className="user-footer__status">
            <span className="user-footer__status-dot"></span>
            Layanan Informasi Lost & Found Kampus
          </div>
        </div>

        {/* NAVIGASI */}
        <nav className="user-footer__nav" aria-label="Navigasi footer">
          <p className="user-footer__heading">Jelajahi</p>
          <span className="user-footer__subheading">
            Akses halaman layanan
          </span>

          <ul>
            {NAV_LINKS.map((item) => (
              <li key={item.tab}>
                <button
                  type="button"
                  onClick={() => onNavigate?.(item.tab)}
                >
                  <span className="user-footer__nav-number">
                    {item.number}
                  </span>
                  <span>{item.label}</span>
                  <span className="user-footer__arrow">↗</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* INFORMASI PAMDAL */}
        <div className="user-footer__contact">
          <p className="user-footer__heading">Lokasi Pos Pamdal</p>
          <span className="user-footer__subheading">
            Tempat penyerahan dan pengambilan barang
          </span>

          <div className="user-footer__location">
            <div className="user-footer__location-icon">⌖</div>
            <div>
              {POS_PAMDAL.map((pos) => (
                <p key={pos} className="user-footer__location-item">
                  {pos}
                </p>
              ))}
            </div>
          </div>

          <div className="user-footer__notice">
            <span className="user-footer__notice-icon">!</span>
            <p>
              Pengambilan barang dilakukan secara langsung di Pos Pamdal
              dengan membawa bukti kepemilikan.
            </p>
          </div>

          <p className="user-footer__extra">
            Barang temuan disimpan di pos hingga 30 hari. Setelah itu,
            hubungi pengawas Pamdal atau BMN.
          </p>
        </div>
      </div>

      {/* BOTTOM */}
      <div className="user-footer__bottom">
        <div className="user-footer__bottom-inner">
          <p>
            © {new Date().getFullYear()} <strong>Siap PBL</strong>.
            Lost & Found Campus System.
          </p>
          <span className="user-footer__bottom-label">
            SMARTER CAMPUS SERVICE
          </span>
        </div>
      </div>
    </footer>
  );
}
