import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import UserDashboard from './halaman/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AdminBarangHilang from './pages/AdminBarangHilang';
import AdminBarangTemuan from './pages/AdminBarangTemuan';
import KonfirmasiPenerimaan from './pages/KonfirmasiPenerimaan';
import BuatLaporanPamdal from './pages/BuatLaporanPamdal';
import PengambilanBarang from './pages/PengambilanBarang';
import AdminRiwayatLaporan from './pages/AdminRiwayatLaporan';
import Pengaturan from './pages/Pengaturan';
import { getLoginUser } from './data/auth';

import './App.css';
import './Landing.css';

// Hanya Pamdal yang boleh membuka halaman admin
function PamdalRoute({ children }) {
  const user = getLoginUser();
  return user?.role === 'pamdal' ? children : <Navigate to="/login" replace />;
}

// Hanya civitas yang sudah login yang boleh membuka dashboard civitas
function CivitasRoute({ children }) {
  const user = getLoginUser();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'pamdal' ? <Navigate to="/dashboard" replace /> : children;
}

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Halaman utama - Landing Page */}
          <Route
            path="/"
            element={
              <main className="main-content">
                <LandingPage />
              </main>
            }
          />

                    {/* Halaman Login */}
          <Route
  path="/login"
  element={
    <main className="login-page">
      <Login />
    </main>
  }
/>

          {/* Dashboard Civitas */}
          <Route
            path="/user-dashboard"
            element={<CivitasRoute><UserDashboard /></CivitasRoute>}
          />

          {/* ===== Halaman Pamdal ===== */}
          <Route path="/dashboard" element={<PamdalRoute><AdminDashboard /></PamdalRoute>} />
          <Route path="/barang-hilang" element={<PamdalRoute><AdminBarangHilang /></PamdalRoute>} />
          <Route path="/barang-temuan" element={<PamdalRoute><AdminBarangTemuan /></PamdalRoute>} />
          <Route path="/konfirmasi-penerimaan" element={<PamdalRoute><KonfirmasiPenerimaan /></PamdalRoute>} />
          <Route path="/buat-laporan" element={<PamdalRoute><BuatLaporanPamdal /></PamdalRoute>} />
          <Route path="/pengambilan-barang" element={<PamdalRoute><PengambilanBarang /></PamdalRoute>} />
          <Route path="/riwayat-laporan" element={<PamdalRoute><AdminRiwayatLaporan /></PamdalRoute>} />
          <Route path="/pengaturan" element={<PamdalRoute><Pengaturan /></PamdalRoute>} />

          {/* Jika alamat tidak ditemukan */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;