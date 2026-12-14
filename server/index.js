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
            pm.id_pamdal, pm.nomor_petugas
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
            c.id_civitas, c.nomor_identitas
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
        id_civitas: user.id_civitas || null,
        id_pamdal: user.id_pamdal || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server jalan di http://localhost:${process.env.PORT}`);
});