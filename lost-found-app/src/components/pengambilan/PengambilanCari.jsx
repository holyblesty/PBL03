import React, { useState } from 'react';
import ItemIcon from '../ItemIcon';

const ITEMS_PER_PAGE = 6;

// Filter yang bisa dipilih dari daftar atau diketik sendiri
const PILIHAN = [
  ['kategori', 'Kategori'],
  ['lokasi', 'Lokasi'],
  ['warna', 'Warna'],
];

// Ubah tanggal kalender (2026-12-22) ke format data (22 Des 2026)
const formatTanggal = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

const cocok = (teks, cari) =>
  !cari || String(teks || '').toLowerCase().includes(cari.trim().toLowerCase());

// Langkah 1: cari postingan di laporan barang temuan.
// Daftar baru muncul setelah Pamdal mengisi pencarian atau salah satu filter.
export default function PengambilanCari({ pesan, daftarAktif, filter, setFilter, onPilih }) {
  const [page, setPage] = useState(1);

  const sudahCari = Boolean(
    filter.search.trim() || filter.kategori || filter.lokasi || filter.warna || filter.tanggal
  );

  const kata = filter.search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const filtered = !sudahCari ? [] : daftarAktif.filter((b) => {
    const teks = [b.id, b.nama, b.merekModel, b.warna, b.deskripsi, b.lokasi, b.ruangan, b.detailLokasi]
      .join(' ')
      .toLowerCase();

    return (
      kata.every((k) => teks.includes(k)) &&
      cocok(b.kategori, filter.kategori) &&
      cocok([b.lokasi, b.ruangan, b.detailLokasi].join(' '), filter.lokasi) &&
      cocok(b.warna, filter.warna) &&
      (!filter.tanggal || b.tanggal === formatTanggal(filter.tanggal))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const items = filtered.slice(start, start + ITEMS_PER_PAGE);

  const onFilter = (nama) => (e) => {
    setFilter({ ...filter, [nama]: e.target.value });
    setPage(1);
  };

  const reset = () => {
    setFilter({ search: '', kategori: '', lokasi: '', status: '', warna: '', tanggal: '' });
    setPage(1);
  };

  return (
    <>
      {pesan && <p className="pb-warn" role="status">{pesan}</p>}

      <div className="bh-filters pb-filters">
        <input
          type="search"
          placeholder="Cari kode / nama / ciri barang"
          aria-label="Cari barang"
          value={filter.search}
          onChange={onFilter('search')}
        />

        {PILIHAN.map(([kunci, label]) => (
          <React.Fragment key={kunci}>
            <input
              type="search"
              list={`daftar-${kunci}`}
              placeholder={`${label} (pilih / ketik)`}
              aria-label={label}
              value={filter[kunci] || ''}
              onChange={onFilter(kunci)}
            />
            <datalist id={`daftar-${kunci}`}>
              {[...new Set(daftarAktif.map((b) => b[kunci]).filter(Boolean))].map((nilai) => (
                <option key={nilai} value={nilai} />
              ))}
            </datalist>
          </React.Fragment>
        ))}

        <input
          type="date"
          aria-label="Tanggal ditemukan"
          title="Tanggal ditemukan"
          value={filter.tanggal || ''}
          onChange={onFilter('tanggal')}
        />

        {sudahCari && (
          <button type="button" className="bh-btn" onClick={reset}>Hapus filter</button>
        )}
      </div>

      {!sudahCari && (
        <div className="pb-placeholder">
          <strong>Postingan belum dicari</strong>
          Ketik nama barang atau pilih filter di atas untuk mengecek apakah postingannya ada di laporan barang temuan.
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
                  key={b.idDb ? `db-${b.idDb}` : b.id}
                >
                  <div className="bh-photo">
                    <span className="bh-badge">{b.status}</span>
                    {b.foto ? (
                      <img src={b.foto} alt={b.nama} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <>
                        <ItemIcon kategori={b.kategori} />
                        <small>[ foto barang ]</small>
                      </>
                    )}
                  </div>

                  <div className="bh-body">
                    <div className="bh-row">
                      <h3 className="bh-name">{b.nama}</h3>
                      <span className="bh-code">{b.id}</span>
                    </div>
                    <div className="bh-meta">{[b.merekModel, b.warna].filter(Boolean).join(' · ')}</div>
                    <div className="bh-loc">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" />
                      </svg>
                      {b.lokasi}
                    </div>
                    <div className="bh-meta">{b.tanggal} · Penemu: {b.penemu}</div>
                    <button type="button" className="bh-btn" disabled={!bisaDiambil} onClick={() => onPilih(b)}>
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