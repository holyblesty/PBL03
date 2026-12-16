import React, { useEffect, useMemo, useState } from 'react';
import AdminNavbar from '../components/AdminNavbar';
import AdminSidebar from '../components/AdminSidebar';
import { getToken } from '../data/auth';
import '../App.css';
import './AdminBarangHilang.css';
import './KonfirmasiPenerimaan.css';

const API_URL = 'http://localhost:2222/api/pamdal/laporan-menunggu';
const ITEMS_PER_PAGE = 5;

const ALASAN_CEPAT = [
  'Barang fisik tidak diserahkan ke Pos Pamdal',
  'Data atau foto laporan tidak sesuai dengan barang',
  'Laporan ganda (sudah pernah dilaporkan)',
  'Barang tidak memenuhi ketentuan penitipan',
];

async function bacaRespons(response) {
  const teks = await response.text();
  if (!teks) return {};
  try {
    return JSON.parse(teks);
  } catch {
    throw new Error('Server tidak mengirim respons JSON. Periksa alamat API dan server backend.');
  }
}

function formatTanggal(value) {
  if (!value) return '-';
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) return String(value);
  return tanggal.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function KonfirmasiPenerimaan() {
  const [daftar, setDaftar] = useState([]);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('detail');
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const fetchDaftar = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch(API_URL, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${getToken() || ''}` },
      });
      const data = await bacaRespons(response);
      if (!response.ok) throw new Error(data.message || 'Gagal mengambil daftar laporan.');
      if (!Array.isArray(data)) throw new Error('Format daftar laporan dari server tidak valid.');
      setDaftar(data.map((row) => ({
        ...row,
        id: row.id_laporan,
        kode: row.kode_laporan || `LF-T-${String(row.id_laporan).padStart(4, '0')}`,
        nama: row.nama_barang || '-',
        penemu: row.nama_penemu || '-',
        lokasi: [row.lokasi, row.ruangan, row.detail_lokasi].filter(Boolean).join(' - '),
        tanggal: formatTanggal(row.tanggal_lapor || row.dibuat_pada),
      })));
    } catch (err) {
      setLoadError(err.message || 'Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDaftar(); }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return daftar;
    return daftar.filter((b) =>
      [b.kode, b.nama, b.penemu, b.lokasi].some((value) => String(value || '').toLowerCase().includes(q))
    );
  }, [daftar, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const items = filtered.slice(start, start + ITEMS_PER_PAGE);

  const handleSearch = (e) => { e.preventDefault(); setQuery(input); setPage(1); };
  const bukaTinjau = (barang) => { setSelected(barang); setMode('detail'); setAlasan(''); setError(''); };
  const tutupModal = () => { if (processing) return; setSelected(null); setMode('detail'); setAlasan(''); setError(''); };

  const prosesKeputusan = async (jenis) => {
    if (!selected || processing) return;
    const teks = alasan.trim();
    if (jenis === 'tolak' && teks.length < 5) {
      setError('Alasan penolakan wajib diisi (minimal 5 karakter).');
      return;
    }

    setProcessing(true);
    setError('');
    try {
      const response = await fetch(`${API_URL.replace('/laporan-menunggu', `/laporan/${selected.id}/${jenis === 'konfirmasi' ? 'konfirmasi' : 'tolak'}`)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${getToken() || ''}`,
        },
        ...(jenis === 'tolak' ? { body: JSON.stringify({ alasan: teks }) } : {}),
      });
      const data = await bacaRespons(response);
      if (!response.ok) throw new Error(data.message || 'Keputusan gagal disimpan.');
      setToast(data.message || 'Perubahan berhasil disimpan.');
      setSelected(null);
      setMode('detail');
      setAlasan('');
      await fetchDaftar();
    } catch (err) {
      setError(err.message || 'Tidak dapat menyimpan keputusan.');
    } finally {
      setProcessing(false);
    }
  };

  const infoHalaman = filtered.length === 0
    ? 'Menampilkan 0 laporan'
    : `Menampilkan ${start + 1}-${Math.min(start + ITEMS_PER_PAGE, filtered.length)} dari ${filtered.length} laporan`;
  const pesanKosong = daftar.length === 0
    ? 'Semua laporan sudah diproses. Tidak ada yang menunggu.'
    : 'Tidak ada laporan yang cocok dengan pencarian.';

  return (
    <div className="admin-container">
      <AdminSidebar />
      <div className="admin-main">
        <AdminNavbar />
        <main className="bh-wrap">
          <h1 className="bh-title">Konfirmasi Penerimaan Barang</h1>
          <p className="bh-sub">Cari laporan penemuan dari civitas yang menyerahkan barang ke Pos Pamdal.</p>
          <div className="kp-banner">{daftar.length} laporan menunggu penerimaan barang fisik di Pos Pamdal</div>

          <form className="kp-search" onSubmit={handleSearch}>
            <div className="kp-search-field">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input type="search" placeholder="Cari kode postingan atau nama penemu..." aria-label="Cari kode postingan atau nama penemu" value={input} onChange={(e) => setInput(e.target.value)} />
            </div>
            <button type="submit" className="kp-search-btn">Cari</button>
          </form>

          {loadError && <p className="kp-error" role="alert">{loadError} <button type="button" onClick={fetchDaftar}>Coba lagi</button></p>}
          <div className="kp-table-wrap">
            <table className="kp-table">
              <thead><tr><th>Kode</th><th>Nama Barang</th><th>Penemu</th><th>Lokasi Temuan</th><th>Tanggal Lapor</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="kp-empty">Memuat laporan dari database...</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={7} className="kp-empty">{pesanKosong}</td></tr>
                ) : items.map((b) => (
                  <tr key={b.id}>
                    <td>{b.kode}</td><td>{b.nama}</td><td>{b.penemu}</td><td>{b.lokasi || '-'}</td><td>{b.tanggal}</td>
                    <td><span className="kp-status">{b.status}</span></td>
                    <td><button type="button" className="kp-tinjau" onClick={() => bukaTinjau(b)}>Tinjau</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bh-footer">
            <span>{infoHalaman}</span>
            <div className="bh-pager">
              <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Halaman sebelumnya">‹</button>
              {Array.from({ length: totalPages }, (_, i) => <button key={i + 1} type="button" className={currentPage === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>)}
              <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} aria-label="Halaman berikutnya">›</button>
            </div>
          </div>
        </main>
      </div>

      {selected && (
        <div className="bh-overlay" onClick={tutupModal}>
          <div className="bh-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{mode === 'detail' ? 'Tinjau Penerimaan Barang' : 'Tolak Laporan Penemuan'}</h3>
            <dl>
              <dt>Kode</dt><dd>{selected.kode}</dd>
              <dt>Nama Barang</dt><dd>{selected.nama}</dd>
              <dt>Penemu</dt><dd>{selected.penemu}</dd>
              <dt>Kategori</dt><dd>{selected.kategori || '-'}</dd>
              <dt>Lokasi Temuan</dt><dd>{selected.lokasi || '-'}</dd>
              <dt>Tanggal Lapor</dt><dd>{selected.tanggal}</dd>
              <dt>Deskripsi</dt><dd>{selected.deskripsi || '-'}</dd>
              <dt>Kronologi</dt><dd>{selected.kronologi || '-'}</dd>
              {selected.foto_path && <><dt>Foto Barang</dt><dd><img src={selected.foto_path} alt={`Foto ${selected.nama}`} style={{ maxWidth: '100%', maxHeight: 220, objectFit: 'contain' }} /></dd></>}
              {selected.foto_lokasi_path && <><dt>Foto Lokasi</dt><dd><img src={selected.foto_lokasi_path} alt={`Foto lokasi ${selected.nama}`} style={{ maxWidth: '100%', maxHeight: 220, objectFit: 'contain' }} /></dd></>}
              <dt>Status</dt><dd>{selected.status}</dd>
            </dl>
            {mode === 'detail' ? (
              <>
                <p className="kp-note">Pastikan barang fisik sudah diterima di Pos Pamdal sebelum mengonfirmasi. Jika barang tidak diserahkan atau data tidak sesuai, tolak laporan ini.</p>
                <div className="kp-actions">
                  <button type="button" className="bh-btn kp-secondary" onClick={tutupModal} disabled={processing}>Tutup</button>
                  <button type="button" className="bh-btn kp-danger" onClick={() => { setMode('tolak'); setError(''); }}>Tolak Laporan</button>
                  <button type="button" className="bh-btn" onClick={() => prosesKeputusan('konfirmasi')} disabled={processing}>{processing ? 'Memproses...' : 'Konfirmasi Diterima'}</button>
                </div>
              </>
            ) : (
              <>
                <p className="kp-warning">Laporan tidak akan dipublikasikan. Alasan penolakan disimpan agar dapat ditelusuri.</p>
                <label className="kp-label" htmlFor="alasanCepat">Pilih alasan cepat (opsional)</label>
                <select id="alasanCepat" className="kp-field" value="" onChange={(e) => { if (e.target.value) { setAlasan(e.target.value); setError(''); } }}>
                  <option value="">-- Pilih alasan --</option>
                  {ALASAN_CEPAT.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <label className="kp-label" htmlFor="alasan">Alasan penolakan *</label>
                <textarea id="alasan" className="kp-field" rows={3} maxLength={500} placeholder="Tulis alasan kenapa laporan tidak bisa dikonfirmasi / dipublikasikan..." value={alasan} onChange={(e) => { setAlasan(e.target.value); setError(''); }} />
                {error && <p className="kp-error" role="alert">{error}</p>}
                <div className="kp-actions">
                  <button type="button" className="bh-btn kp-secondary" onClick={() => { setMode('detail'); setError(''); }} disabled={processing}>Kembali</button>
                  <button type="button" className="bh-btn kp-danger" onClick={() => prosesKeputusan('tolak')} disabled={processing}>{processing ? 'Memproses...' : 'Ya, Tolak Laporan'}</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {toast && <div className="kp-toast" role="status">{toast}</div>}
    </div>
  );
}
