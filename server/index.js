const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const db = require('./db');

const app = express();

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174'] }));
app.use(express.json());

// NIM = 10 angka
const FORMAT_NIM = /^\d{10}$/;

// Cek server hidup: buka http://localhost:2222/api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ---------- Login Pamdal: 3 akun tetap, pakai username ----------
async function loginPamdal(username, password) {
  const [rows] = await db.query(
    `SELECT p.id_pengguna, p.username, p.password, p.nama_pengguna, p.email, p.role,
            pm.id_pamdal, pm.nomor_petugas, pm.telepon
     FROM pengguna p
     JOIN pamdal pm ON pm.pengguna_id = p.id_pengguna
     WHERE p.username = ? AND p.role = 'pamdal' AND p.aktif = 1
     LIMIT 1`,
    [username]
  );
  const user = rows[0];
  if (!user) return null;

  const cocok = await bcrypt.compare(password, user.password);
  return cocok ? user : null;
}

// ---------- Login Civitas ----------
// SEMENTARA: verifikasi lewat database lokal.
// Nanti bagian ini diganti dengan pemanggilan API kampus.
async function loginCivitas(nim, password) {
  const [rows] = await db.query(
    `SELECT p.id_pengguna, p.username, p.password, p.nama_pengguna, p.email, p.role,
            c.id_civitas, c.nomor_identitas, c.telepon
     FROM pengguna p
     JOIN civitas_kampus c ON c.pengguna_id = p.id_pengguna
     WHERE c.nomor_identitas = ? AND p.role = 'civitas' AND p.aktif = 1
     LIMIT 1`,
    [nim]
  );
  const user = rows[0];
  if (!user) return null;

  const cocok = await bcrypt.compare(password, user.password);
  return cocok ? user : null;
}

// ---------- LOGIN ----------
app.post('/api/login', async (req, res) => {
  try {
    const { identifier, password, role } = req.body;

    if (!identifier || !password) {
      return res
        .status(400)
        .json({ success: false, message: 'Data login wajib diisi lengkap' });
    }

    let user;

    if (role === 'pamdal') {
      user = await loginPamdal(String(identifier).trim(), password);
      if (!user) {
        return res
          .status(401)
          .json({ success: false, message: 'Username atau kata sandi salah' });
      }
    } else {
      if (!FORMAT_NIM.test(identifier)) {
        return res
          .status(400)
          .json({ success: false, message: 'NIM harus 10 angka' });
      }
      user = await loginCivitas(identifier, password);
      if (!user) {
        return res
          .status(401)
          .json({ success: false, message: 'NIM atau kata sandi salah' });
      }
    }

    const token = jwt.sign(
      {
        id: user.id_pengguna,
        role: user.role,
        id_civitas: user.id_civitas || null,
        id_pamdal: user.id_pamdal || null,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      success: true,
      message: 'Login berhasil',
      token,
      user: {
        id: user.id_pengguna,
        username: user.username,
        nama: user.nama_pengguna,
        email: user.email,
        role: user.role,
        nomor_identitas: user.nomor_identitas || null,
        nikNim: user.nomor_identitas || user.nomor_petugas || null,
        noHp: user.telepon || '',
        id_civitas: user.id_civitas || null,
        id_pamdal: user.id_pamdal || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
});

// ---------- Cek token JWT (dipakai endpoint yang butuh login) ----------
function verifikasiToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Sesi login habis. Silakan login kembali' });
  }
}

// Hanya Pamdal
function hanyaPamdal(req, res, next) {
  if (req.user?.role !== 'pamdal' || !req.user?.id_pamdal) {
    return res.status(403).json({ success: false, message: 'Hanya Pamdal yang boleh mengakses ini' });
  }
  next();
}

const POLA_HP = /^(\+62|62|0)8[0-9]{8,12}$/;
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- Ubah profil Pamdal (halaman Pengaturan) ----------
app.put('/api/profil', verifikasiToken, hanyaPamdal, async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  const nikNim = String(req.body.nikNim || '').trim();
  const noHp = String(req.body.noHp || '').replace(/[\s-]/g, '');
  const email = String(req.body.email || '').trim();

  if (!nama || !nikNim) {
    return res.status(400).json({ success: false, message: 'Nama lengkap dan NIK / NIM wajib diisi.' });
  }
  if (noHp && !POLA_HP.test(noHp)) {
    return res.status(400).json({ success: false, message: 'Format No HP tidak valid. Contoh: 081234567890.' });
  }
  if (email && !POLA_EMAIL.test(email)) {
    return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
  }

  const koneksi = await db.getConnection();
  try {
    await koneksi.beginTransaction();
    await koneksi.query(
      'UPDATE pengguna SET nama_pengguna = ?, email = ? WHERE id_pengguna = ?',
      [nama, email || null, req.user.id]
    );
    await koneksi.query(
      'UPDATE pamdal SET nomor_petugas = ?, telepon = ? WHERE id_pamdal = ?',
      [nikNim, noHp || null, req.user.id_pamdal]
    );
    await koneksi.commit();

    res.json({
      success: true,
      message: 'Profil berhasil diperbarui.',
      user: { id: req.user.id, nama, nikNim, noHp, email },
    });
  } catch (err) {
    await koneksi.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      const pesan = String(err.message).includes('email')
        ? 'Email sudah dipakai akun lain.'
        : 'NIK / NIM sudah dipakai akun lain.';
      return res.status(409).json({ success: false, message: pesan });
    }
    console.error(err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  } finally {
    koneksi.release();
  }
});

// ---------- Ubah kata sandi (halaman Pengaturan) ----------
app.put('/api/ubah-password', verifikasiToken, async (req, res) => {
  try {
    const { lama, baru } = req.body;

    if (!lama || !baru) {
      return res.status(400).json({ success: false, message: 'Semua kolom kata sandi wajib diisi.' });
    }
    if (String(baru).length < 6) {
      return res.status(400).json({ success: false, message: 'Kata sandi baru minimal 6 karakter.' });
    }
    if (baru === lama) {
      return res.status(400).json({ success: false, message: 'Kata sandi baru tidak boleh sama dengan yang lama.' });
    }

    const [rows] = await db.query('SELECT password FROM pengguna WHERE id_pengguna = ? AND aktif = 1', [req.user.id]);
    if (!rows[0]) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    }

    const cocok = await bcrypt.compare(lama, rows[0].password);
    if (!cocok) {
      return res.status(400).json({ success: false, message: 'Kata sandi lama salah.' });
    }

    const hash = await bcrypt.hash(baru, 12);
    await db.query('UPDATE pengguna SET password = ? WHERE id_pengguna = ?', [hash, req.user.id]);

    res.json({ success: true, message: 'Kata sandi berhasil diubah. Gunakan kata sandi baru saat login berikutnya.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server jalan di http://localhost:${process.env.PORT}`);
});