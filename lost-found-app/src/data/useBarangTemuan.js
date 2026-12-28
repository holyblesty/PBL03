import { useEffect, useState } from 'react';
import barangTemuan from './barangTemuan';
import { getToken } from './auth';

export default function useBarangTemuan() {
  const [laporanBaru, setLaporanBaru] = useState([]);

  useEffect(() => {
    const muat = async () => {
      try {
        const response = await fetch('http://localhost:2222/api/pamdal/laporan-temuan', {
          headers: { Authorization: `Bearer ${getToken() || ''}` },
        });
        const data = await response.json();
        if (response.ok) setLaporanBaru(data);
      } catch (error) {
        console.error('Gagal memuat laporan temuan:', error);
      }
    };

    muat();
    const interval = setInterval(muat, 15000);
    return () => clearInterval(interval);
  }, []);

  return [...laporanBaru, ...barangTemuan];
}