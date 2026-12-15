import { getLoginUser, getToken } from './auth';

const API_URL = 'http://localhost:2222/api';
const KEY_FOTO = 'fotoProfilPamdal';

// Akun Pamdal yang sedang login (null kalau belum login / bukan Pamdal).
// Datanya berasal dari respons login backend (tabel pengguna + pamdal).
export function ambilAkunLogin() {
  const user = getLoginUser();
  if (!user || user.role !== 'pamdal') return null;

  return {
    id: user.id,
    nama: user.nama || '',
    nikNim: user.nikNim || '',
    noHp: user.noHp || '',
    email: user.email || '',
    fotoProfil: user.fotoProfil || '',
  };
}

// Kirim perubahan ke backend. Mengembalikan { ok, message }
async function kirimPut(path, body) {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));

    return {
      ok: response.ok && data.success === true,
      message: data.message || 'Terjadi kesalahan. Coba lagi.',
    };
  } catch {
    return {
      ok: false,
      message: 'Server tidak bisa dihubungi. Pastikan backend (port 2222) sedang berjalan.',
    };
  }
}

// data: { nama, nikNim, noHp, email, fotoProfil }
export async function simpanProfilPamdal(id, data) {
  const { fotoProfil, ...profil } = data;
  const hasil = await kirimPut('/profil', profil);
  if (!hasil.ok) return hasil;

  try {
    // Samakan data login di browser dengan yang baru disimpan
    const user = getLoginUser();
    localStorage.setItem('loginUser', JSON.stringify({ ...user, ...profil, fotoProfil }));

    const semuaFoto = JSON.parse(localStorage.getItem(KEY_FOTO) || '{}');
    if (fotoProfil) semuaFoto[id] = fotoProfil;
    else delete semuaFoto[id];
    localStorage.setItem(KEY_FOTO, JSON.stringify(semuaFoto));
  } catch (err) {
    console.error('Gagal menyimpan data di browser:', err);
    return { ok: false, message: 'Profil tersimpan, tetapi foto gagal disimpan di browser (penyimpanan penuh).' };
  }

  return hasil;
}

export function ubahKataSandiPamdal(lama, baru) {
  return kirimPut('/ubah-password', { lama, baru });
}