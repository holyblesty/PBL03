import React, { useEffect, useState } from 'react';

const API_URL = 'http://localhost:2222/api/laporan';

const formatTanggal = (tanggal) =>
  tanggal
    ? new Date(tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : '-';

export default function LaporanHilangTerbaru() {
  const [laporan, setLaporan] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const muat = async () => {
      try {
        const response = await fetch(API_URL);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Gagal mengambil laporan.');
        setLaporan(data.filter((item) => item.jenis_laporan === 'hilang'));
        setError('');
      } catch (err) {
        setError(err.message);
      }
    };

    muat();
    const interval = setInterval(muat, 15000); // cek laporan baru tiap 15 detik
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="table-card" style={{ marginTop: '24px' }}>
      <div className="table-header-wrapper">
        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#111827' }}>
          Laporan Kehilangan dari Civitas ({laporan.length})
        </h3>
      </div>

      {error && <p style={{ color: '#DC2626', padding: '0 16px' }}>{error}</p>}

      <div style={{ overflowX: 'auto' }}>
        <table className="modern-table">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Nama Barang</th>
              <th>Kategori</th>
              <th>Lokasi</th>
              <th>Tanggal Hilang</th>
              <th>Kronologi</th>
            </tr>
          </thead>
          <tbody>
            {laporan.length === 0 && (
              <tr>
                <td colSpan="6">Belum ada laporan kehilangan.</td>
              </tr>
            )}
            {laporan.map((item) => (
              <tr key={item.id_laporan}>
                <td>
                  {item.foto_path ? (
                    <img
                      src={item.foto_path}
                      alt={item.nama_barang}
                      style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 6 }}
                    />
                  ) : '-'}
                </td>
                <td>{item.nama_barang}</td>
                <td>{item.kategori}</td>
                <td>{[item.lokasi, item.ruangan].filter(Boolean).join(' - ')}</td>
                <td>{formatTanggal(item.tanggal_kejadian)}</td>
                <td>{item.kronologi}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}