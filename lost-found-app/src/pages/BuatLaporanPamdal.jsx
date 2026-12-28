import React from 'react';
import { useNavigate } from 'react-router-dom';
import AdminNavbar from '../components/AdminNavbar';
import AdminSidebar from '../components/AdminSidebar';
import ReportForm from '../components/ReportForm';
import { getToken } from '../data/auth';
import '../App.css';

const API_URL = 'http://localhost:2222/api/pamdal/laporan-temuan';

// Mengubah file foto menjadi Data URL agar bisa dikirim ke server
function fileToDataUrl(file) {
  if (!(file instanceof File)) return Promise.resolve(file || '');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Foto gagal dibaca.'));
    reader.readAsDataURL(file);
  });
}

async function bacaRespons(response) {
  const teks = await response.text();
  if (!teks) return {};
  try {
    return JSON.parse(teks);
  } catch {
    throw new Error('Server tidak mengirim respons JSON. Periksa alamat API dan server backend.');
  }
}

// Pamdal membuat laporan penemuan sendiri.
// Isi formulir sama dengan laporan penemuan Civitas.
// Laporan berstatus "Menunggu Penerimaan Barang" dan hanya muncul di Konfirmasi Penerimaan.
export default function BuatLaporanPamdal() {
  const navigate = useNavigate();

  const kirimLaporan = async (payload) => {
    const foto = await fileToDataUrl(payload.foto);

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${getToken() || ''}`,
      },
      body: JSON.stringify({ ...payload, foto, fotoLokasi: undefined }),
    });

    const data = await bacaRespons(response);
    if (!response.ok) throw new Error(data.message || 'Laporan gagal dikirim.');
  };

  return (
    <div className="admin-container">
      <AdminSidebar />

      <div className="admin-main">
        <AdminNavbar />

        <ReportForm
          startPage="temuan"
          onBack={() => navigate('/dashboard')}
          onSubmitReport={kirimLaporan}
        />
      </div>
    </div>
  );
}