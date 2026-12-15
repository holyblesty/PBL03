export function getLoginUser() {
  try {
    const user = localStorage.getItem('loginUser');
    if (!user) return null;

    const data = JSON.parse(user);

    // Foto profil belum punya kolom di database, jadi disimpan di browser per akun
    if (!data.fotoProfil) {
      const foto = JSON.parse(localStorage.getItem('fotoProfilPamdal') || '{}');
      data.fotoProfil = foto[data.id] || '';
    }

    return data;
  } catch (error) {
    console.error('Gagal membaca data login:', error);
    return null;
  }
}

export function getToken() {
  return localStorage.getItem('authToken');
}

export function logout() {
  localStorage.removeItem('loginUser');
  localStorage.removeItem('authToken');
}