import React, { useMemo, useState } from 'react';
import ItemIcon from '../ItemIcon';

const ITEMS_PER_PAGE = 6;

// Langkah 1: cari postingan di laporan barang temuan (tampilan sama dengan Daftar Barang Temuan).
// Daftar baru muncul setelah Pamdal mengetik nama atau memilih filter.
export default function PengambilanCari({ pesan, daftarAktif, filter, setFilter, onPilih }) {
  const [page, setPage] = useState(1);

  const kategoriList = useMemo(() => [...new Set(daftarAktif.map((b) => b.kategori))], [daftarAktif]);
  const lokasiList = useMemo(() => [...new Set(daftarAktif.map((b) => b.lokasi))], [daftarAktif]);
  const statusList = useMemo(() => [...new Set(daftarAktif.map((b) => b.status))], [daftarAktif]);

  const sudahCari = Boolean(filter.search.trim() || filter.kategori || filter.lokasi || filter.status);

  const filtered = useMemo(() => {
    if (!sudahCari) return [];
    const q = filter.search.trim().toLowerCase();
    return daftarAktif.filter(
      (b) =>
        (!q || b.id.toLowerCase().includes(q) || b.nama.toLowerCase().includes(q)) &&
        (!filter.kategori || b.kategori === filter.kategori) &&
        (!filter.lokasi || b.lokasi === filter.lokasi) &&
        (!filter.status || b.status === filter.status)
    );
  }, [daftarAktif, filter, sudahCari]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const items = filtered.slice(start, start + ITEMS_PER_PAGE);

  const onFilter = (nama) => (e) => {
    setFilter({ ...filter, [nama]: e.target.value });
    setPage(1);
  };

  return (
    <>
      {pesan && <p className="pb-warn" role="status">{pesan}</p>}

      <div className="bh-filters">
        <input
          type="search"
          placeholder="Cari kode / nama barang"
          aria-label="Cari kode atau nama barang"
          value={filter.search}
          onChange={onFilter('search')}
        />
        <select value={filter.kategori} onChange={onFilter('kategori')} aria-label="Kategori">
          <option value="">Kategori</option>
          {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <select value={filter.lokasi} onChange={onFilter('lokasi')} aria-label="Lokasi">
          <option value="">Lokasi</option>
          {lokasiList.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <select value={filter.status} onChange={onFilter('status')} aria-label="Status">
          <option value="">Status</option>
          {statusList.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {!sudahCari && (
        <div className="pb-placeholder">
          <strong>Postingan belum dicari</strong>
          Ketik nama barang atau pilih kategori di atas untuk mengecek apakah postingannya ada di laporan barang temuan.
        </div>
      )}

      {sudahCari && (
        <>
          <section className="bh-grid">
            {items.length === 0 && (
              <div className="bh-empty">
                Tidak ada postingan barang temuan yang cocok. Barang ini belum dilaporkan sebagai temuan.
              </div>
            )}

            {items.map((b) => {
              const bisaDiambil = b.status === 'Dipublikasikan';
              return (
                <article
                  className={`bh-card${bisaDiambil ? ' pilih' : ''}`}
                  key={b.id}
                  onClick={bisaDiambil ? () => onPilih(b) : undefined}
                >
                  <div className="bh-photo">
                    <span className="bh-badge">{b.status}</span>
                    <ItemIcon kategori={b.kategori} />
                    <small>[ foto barang ]</small>
                  </div>

                  <div className="bh-body">
                    <div className="bh-row">
                      <h3 className="bh-name">{b.nama}</h3>
                      <span className="bh-code">{b.id}</span>
                    </div>
                    <div className="bh-loc">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" />
                      </svg>
                      {b.lokasi}
                    </div>
                    <div className="bh-meta">{b.tanggal} · Penemu: {b.penemu}</div>
                    <button type="button" className="bh-btn" disabled={!bisaDiambil}>
                      {bisaDiambil ? 'Pilih Barang' : 'Belum bisa diambil'}
                    </button>
                    {!bisaDiambil && (
                      <span className="bh-note">Barang belum diterima di Pos Pamdal / belum dipublikasikan.</span>
                    )}
                  </div>
                </article>
              );
            })}
          </section>

          <div className="bh-footer">
            <span>
              {filtered.length === 0
                ? 'Menampilkan 0 laporan'
                : `Menampilkan ${start + 1}-${Math.min(start + ITEMS_PER_PAGE, filtered.length)} dari ${filtered.length} laporan`}
            </span>

            <div className="bh-pager">
              <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Halaman sebelumnya">‹</button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  key={i + 1}
                  type="button"
                  className={currentPage === i + 1 ? 'active' : ''}
                  onClick={() => setPage(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} aria-label="Halaman berikutnya">›</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}