
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 2222);
const UPLOAD_ROOT = path.join(__dirname, 'uploads', 'laporan');
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174'] }));
app.use(express.json({ limit: '16mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const FORMAT_NIM = /^\d{10}$/;
const POLA_HP = /^(\+62|62|0)8[0-9]{8,12}$/;
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ======================================================
// HEALTH CHECK
// ======================================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ======================================================
// LOGIN PAMDAL
// ======================================================

async function loginPamdal(username, password) {
  const [rows] = await db.query(
    `SELECT p.id_pengguna, p.username, p.password,
            p.nama_pengguna, p.email, p.role,
            pm.id_pamdal, pm.nomor_petugas, pm.telepon
     FROM pengguna p
     JOIN pamdal pm ON pm.pengguna_id = p.id_pengguna
     WHERE p.username = ?
       AND p.role = 'pamdal'
       AND p.aktif = 1
     LIMIT 1`,
    [username]
  );

  const user = rows[0];
  if (!user) return null;

  const cocok = await bcrypt.compare(password, user.password);
  return cocok ? user : null;
}

// ======================================================
// LOGIN CIVITAS
// ======================================================

async function loginCivitas(nim, password) {
  const [rows] = await db.query(
    `SELECT p.id_pengguna, p.username, p.password,
            p.nama_pengguna, p.email, p.role,
            c.id_civitas, c.nomor_identitas, c.telepon
     FROM pengguna p
     JOIN civitas_kampus c ON c.pengguna_id = p.id_pengguna
     WHERE c.nomor_identitas = ?
       AND p.role = 'civitas'
       AND p.aktif = 1
     LIMIT 1`,
    [nim]
  );

  const user = rows[0];
  if (!user) return null;

  const cocok = await bcrypt.compare(password, user.password);
  return cocok ? user : null;
}

// ======================================================
// LOGIN GABUNGAN CIVITAS DAN PAMDAL
// ======================================================

app.post('/api/login', async (req, res) => {
  try {
    const { identifier, password, role } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Data login wajib diisi lengkap'
      });
    }

    let user;

    if (role === 'pamdal') {
      user = await loginPamdal(String(identifier).trim(), password);

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Username atau kata sandi salah'
        });
      }
    } else if (role === 'civitas') {
      if (!FORMAT_NIM.test(String(identifier))) {
        return res.status(400).json({
          success: false,
          message: 'NIM harus 10 angka'
        });
      }

      user = await loginCivitas(String(identifier), password);

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'NIM atau kata sandi salah'
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Role login tidak valid'
      });
    }

    const token = jwt.sign(
      {
        id: user.id_pengguna,
        role: user.role,
        id_civitas: user.id_civitas || null,
        id_pamdal: user.id_pamdal || null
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
        id_pamdal: user.id_pamdal || null
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
});

// ======================================================
// AUTENTIKASI JWT
// ======================================================

function verifikasiToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ')
    ? header.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Silakan login terlebih dahulu'
    });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Sesi login habis. Silakan login kembali'
    });
  }
}

function hanyaPamdal(req, res, next) {
  if (req.user?.role !== 'pamdal' || !req.user?.id_pamdal) {
    return res.status(403).json({
      success: false,
      message: 'Hanya Pamdal yang boleh mengakses ini'
    });
  }

  next();
}

function hanyaCivitas(req, res, next) {
  if (req.user?.role !== 'civitas' || !req.user?.id) {
    return res.status(403).json({
      success: false,
      message: 'Hanya Civitas yang boleh mengakses laporan ini'
    });
  }

  next();
}

// ======================================================
// HELPER UMUM
// ======================================================

function ambilNilai(teks) {
  return typeof teks === 'string' ? teks.trim() : '';
}

function validasiJenis(jenis) {
  return jenis === 'hilang' || jenis === 'temuan';
}

async function simpanFotoDataUrl(dataUrl) {
  if (!dataUrl) return null;

  if (typeof dataUrl !== 'string') {
    throw new Error('Format foto tidak valid.');
  }

  const cocok = dataUrl.match(
    /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/
  );

  if (!cocok) {
    throw new Error('Foto harus berupa JPG, PNG, WEBP, atau GIF.');
  }

  const mime = cocok[1];
  const buffer = Buffer.from(cocok[2], 'base64');

  if (!buffer.length || buffer.length > MAX_PHOTO_BYTES) {
    throw new Error('Ukuran foto maksimal 5 MB.');
  }

  const ekstensi = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif'
  }[mime];

  await fs.promises.mkdir(UPLOAD_ROOT, { recursive: true });

  const namaFile = `${Date.now()}-${crypto.randomUUID()}${ekstensi}`;

  await fs.promises.writeFile(
    path.join(UPLOAD_ROOT, namaFile),
    buffer
  );

  return `/uploads/laporan/${namaFile}`;
}

async function hapusFotoLokal(fotoPath) {
  if (!fotoPath || !fotoPath.startsWith('/uploads/laporan/')) {
    return;
  }

  const namaFile = path.basename(fotoPath);

  try {
    await fs.promises.unlink(
      path.join(UPLOAD_ROOT, namaFile)
    );
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Foto lama gagal dihapus:', err);
    }
  }
}

async function ambilKategoriId(koneksi, namaKategori) {
  const nama = ambilNilai(namaKategori);

  if (!nama) {
    throw new Error('Kategori barang wajib dipilih.');
  }

  await koneksi.query(
    `INSERT INTO kategori_barang (nama_kategori)
     VALUES (?)
     ON DUPLICATE KEY UPDATE
     id_kategori = LAST_INSERT_ID(id_kategori)`,
    [nama]
  );

  const [rows] = await koneksi.query(
    `SELECT id_kategori
     FROM kategori_barang
     WHERE nama_kategori = ?
     LIMIT 1`,
    [nama]
  );

  if (!rows[0]) {
    throw new Error('Kategori barang tidak ditemukan.');
  }

  return rows[0].id_kategori;
}

async function validasiPemilikCivitas(
  koneksi,
  userId,
  nomorIdentitas
) {
  const [rows] = await koneksi.query(
    `SELECT p.id_pengguna, p.nama_pengguna,
            c.id_civitas, c.nomor_identitas
     FROM pengguna p
     JOIN civitas_kampus c
       ON c.pengguna_id = p.id_pengguna
     WHERE p.id_pengguna = ?
       AND p.role = 'civitas'
       AND p.aktif = 1
     LIMIT 1`,
    [userId]
  );

  if (!rows[0]) {
    throw new Error(
      'Data akun Civitas tidak ditemukan. Silakan login kembali.'
    );
  }

  if (
    ambilNilai(nomorIdentitas) !== rows[0].nomor_identitas
  ) {
    throw new Error(
      'Nomor identitas pada formulir tidak sesuai dengan akun yang sedang login.'
    );
  }

  return rows[0];
}

async function simpanDetailDanSaksi(
  koneksi,
  laporanId,
  payload
) {
  const namaBarang = ambilNilai(payload.namaBarang);
  const kronologi = ambilNilai(payload.kronologi);

  if (!namaBarang || !kronologi) {
    throw new Error(
      'Nama barang dan kronologi wajib diisi.'
    );
  }

  await koneksi.query(
    `INSERT INTO detail_barang
      (laporan_id, nama_barang, merek_model,
       warna, deskripsi, kronologi)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       nama_barang = VALUES(nama_barang),
       merek_model = VALUES(merek_model),
       warna = VALUES(warna),
       deskripsi = VALUES(deskripsi),
       kronologi = VALUES(kronologi)`,
    [
      laporanId,
      namaBarang,
      ambilNilai(payload.merekModel) || null,
      ambilNilai(payload.warna) || null,
      ambilNilai(payload.deskripsi) || null,
      kronologi
    ]
  );

  const namaSaksi = ambilNilai(payload.namaSaksi);
  const ttdSaksi = ambilNilai(payload.ttdSaksi) || null;

  if (namaSaksi) {
    await koneksi.query(
      `INSERT INTO saksi_laporan
        (laporan_id, nama_saksi, ttd_saksi)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         nama_saksi = VALUES(nama_saksi),
         ttd_saksi = VALUES(ttd_saksi)`,
      [laporanId, namaSaksi, ttdSaksi]
    );
  } else {
    await koneksi.query(
      'DELETE FROM saksi_laporan WHERE laporan_id = ?',
      [laporanId]
    );
  }
}

// Menyimpan foto barang dan foto lokasi secara terpisah.
async function simpanFotoKeDatabase(
  koneksi,
  laporanId,
  fotoBarangPath,
  fotoLokasiPath
) {
  await koneksi.query(
    'DELETE FROM foto_laporan WHERE laporan_id = ?',
    [laporanId]
  );

  if (fotoBarangPath) {
    await koneksi.query(
      `INSERT INTO foto_laporan
        (laporan_id, foto_path, jenis_foto)
       VALUES (?, ?, 'barang')`,
      [laporanId, fotoBarangPath]
    );
  }

  if (fotoLokasiPath) {
    await koneksi.query(
      `INSERT INTO foto_laporan
        (laporan_id, foto_path, jenis_foto)
       VALUES (?, ?, 'lokasi')`,
      [laporanId, fotoLokasiPath]
    );
  }
}

function buatUrlFoto(req, fotoPath) {
  return fotoPath
    ? `${req.protocol}://${req.get('host')}${fotoPath}`
    : '';
}

// ======================================================
// CIVITAS: KATALOG LAPORAN PUBLIK
// ======================================================

app.get('/api/laporan', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT
          l.id_laporan,
          l.jenis_laporan,
          l.status,
          l.tanggal_kejadian,
          l.waktu_kejadian,
          l.lokasi,
          l.ruangan,
          l.detail_lokasi,
          d.nama_barang,
          d.merek_model,
          d.warna,
          d.deskripsi,
          d.kronologi,
          k.nama_kategori AS kategori,
          fb.foto_path AS foto_path,
          fl.foto_path AS foto_lokasi_path
       FROM laporan l
       JOIN detail_barang d
         ON d.laporan_id = l.id_laporan
       JOIN kategori_barang k
         ON k.id_kategori = l.kategori_id
       LEFT JOIN foto_laporan fb
         ON fb.laporan_id = l.id_laporan
         AND fb.jenis_foto = 'barang'
       LEFT JOIN foto_laporan fl
         ON fl.laporan_id = l.id_laporan
         AND fl.jenis_foto = 'lokasi'
       WHERE l.status = 'Dipublikasikan'
       ORDER BY l.dibuat_pada DESC`
    );

    res.json(rows.map(row => ({
      ...row,
      foto_path: buatUrlFoto(req, row.foto_path),
      foto_lokasi_path: buatUrlFoto(req, row.foto_lokasi_path)
    })));
  } catch (err) {
    console.error('GET /api/laporan:', err);

    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data laporan dari database.'
    });
  }
});

// ======================================================
// CIVITAS: RIWAYAT LAPORAN
// ======================================================

app.get(
  '/api/laporan/riwayat',
  verifikasiToken,
  hanyaCivitas,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT
            l.id_laporan,
            l.jenis_laporan,
            l.status,
            l.tanggal_kejadian,
            l.waktu_kejadian,
            l.lokasi,
            l.ruangan,
            l.detail_lokasi,
            l.ttd_pelapor,
            l.ttd_pamdal,
            l.diterima_pamdal,
            l.diterima_pada,
            l.dibuat_pada,
            p.nama_pengguna AS nama_pelapor,
            c.nomor_identitas,
            c.tempat_lahir,
            c.tanggal_lahir,
            c.agama,
            c.alamat,
            c.telepon,
            d.nama_barang,
            d.merek_model,
            d.warna,
            d.deskripsi,
            d.kronologi,
            k.nama_kategori AS kategori,
            fb.foto_path AS foto_path,
            fl.foto_path AS foto_lokasi_path,
            s.nama_saksi,
            s.ttd_saksi,
            (SELECT rs.keterangan
             FROM riwayat_status rs
             WHERE rs.laporan_id = l.id_laporan
               AND rs.status_baru = 'Ditolak'
             ORDER BY rs.waktu_perubahan DESC
             LIMIT 1) AS pesan_pamdal
         FROM laporan l
         JOIN pengguna p
           ON p.id_pengguna = l.pengguna_id
         LEFT JOIN civitas_kampus c
           ON c.pengguna_id = l.pengguna_id
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         JOIN kategori_barang k
           ON k.id_kategori = l.kategori_id
         LEFT JOIN saksi_laporan s
           ON s.laporan_id = l.id_laporan
         LEFT JOIN foto_laporan fb
           ON fb.laporan_id = l.id_laporan
           AND fb.jenis_foto = 'barang'
         LEFT JOIN foto_laporan fl
           ON fl.laporan_id = l.id_laporan
           AND fl.jenis_foto = 'lokasi'
         WHERE l.pengguna_id = ?
         ORDER BY l.dibuat_pada DESC`,
        [req.user.id]
      );

      res.json(rows.map(row => ({
        ...row,
        id: row.id_laporan,
        jenisLaporan: row.jenis_laporan,
        namaPelapor: row.nama_pelapor,
        nomorIdentitas: row.nomor_identitas,
        tempatLahir: row.tempat_lahir,
        tanggalLahir: row.tanggal_lahir,
        namaBarang: row.nama_barang,
        merekModel: row.merek_model || '',
        warna: row.warna || '',
        tanggalKejadian: row.tanggal_kejadian,
        waktuKejadian: row.waktu_kejadian,
        detailLokasi: row.detail_lokasi || '',
        namaSaksi: row.nama_saksi || '',
        ttdSaksi: row.ttd_saksi || '',
        namaPamdal: '',
        foto: buatUrlFoto(req, row.foto_path),
        fotoLokasi: buatUrlFoto(req, row.foto_lokasi_path),
        foto_lokasi_path: buatUrlFoto(req, row.foto_lokasi_path),
        buktiFoto: buatUrlFoto(req, row.foto_path),
        pesanPamdal: row.pesan_pamdal ||
          `Status laporan: ${row.status}.`
      })));
    } catch (err) {
      console.error('GET /api/laporan/riwayat:', err);

      res.status(500).json({
        success: false,
        message: 'Gagal mengambil riwayat laporan.'
      });
    }
  }
);

// ======================================================
// CIVITAS: BUAT LAPORAN
// ======================================================

app.post(
  '/api/laporan',
  verifikasiToken,
  hanyaCivitas,
  async (req, res) => {
    let fotoPath = null;
    let fotoLokasiPath = null;
    let koneksi;

    try {
      const payload = req.body || {};
      const jenis = payload.jenisLaporan;

      if (!validasiJenis(jenis)) {
        return res.status(400).json({
          success: false,
          message: 'Jenis laporan tidak valid.'
        });
      }

      const wajib = [
        'namaPelapor',
        'nomorIdentitas',
        'telepon',
        'namaBarang',
        'kategori',
        'tanggalKejadian',
        'waktuKejadian',
        'lokasi',
        'ruangan',
        'kronologi',
        'ttdPelapor'
      ];

      const kosong = wajib.find(
        field => !ambilNilai(payload[field])
      );

      if (kosong) {
        return res.status(400).json({
          success: false,
          message: 'Lengkapi semua kolom wajib pada formulir.'
        });
      }

      if (
        jenis === 'temuan' &&
        (
          !ambilNilai(payload.deskripsi) ||
          !ambilNilai(payload.namaPamdal) ||
          !ambilNilai(payload.ttdPamdal)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: 'Deskripsi serta tanda tangan dan nama Pamdal wajib diisi untuk laporan penemuan.'
        });
      }

      fotoPath = await simpanFotoDataUrl(payload.foto);
      fotoLokasiPath = await simpanFotoDataUrl(
        payload.fotoLokasi
      );

      koneksi = await db.getConnection();
      await koneksi.beginTransaction();

      const akun = await validasiPemilikCivitas(
        koneksi,
        req.user.id,
        payload.nomorIdentitas
      );

      const kategoriId = await ambilKategoriId(
        koneksi,
        payload.kategori
      );

      const status = jenis === 'hilang'
        ? 'Dipublikasikan'
        : 'Menunggu Penerimaan Barang';

      await koneksi.query(
        `UPDATE civitas_kampus
         SET tempat_lahir = COALESCE(?, tempat_lahir),
             tanggal_lahir = COALESCE(?, tanggal_lahir),
             agama = COALESCE(?, agama),
             alamat = COALESCE(?, alamat),
             telepon = ?
         WHERE pengguna_id = ?`,
        [
          ambilNilai(payload.tempatLahir) || null,
          ambilNilai(payload.tanggalLahir) || null,
          ambilNilai(payload.agama) || null,
          ambilNilai(payload.alamat) || null,
          ambilNilai(payload.telepon),
          akun.id_pengguna
        ]
      );

      const [insertLaporan] = await koneksi.query(
        `INSERT INTO laporan
          (pengguna_id, kategori_id, jenis_laporan, status,
           tanggal_kejadian, waktu_kejadian, lokasi,
           ruangan, detail_lokasi, ttd_pelapor,
           diterima_pamdal, ttd_pamdal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          akun.id_pengguna,
          kategoriId,
          jenis,
          status,
          payload.tanggalKejadian,
          payload.waktuKejadian,
          ambilNilai(payload.lokasi),
          ambilNilai(payload.ruangan),
          ambilNilai(payload.detailLokasi) || null,
          ambilNilai(payload.ttdPelapor),
          jenis === 'temuan'
            ? (ambilNilai(payload.ttdPamdal) || null)
            : null
        ]
      );

      const laporanId = insertLaporan.insertId;

      await simpanDetailDanSaksi(
        koneksi,
        laporanId,
        payload
      );

      await simpanFotoKeDatabase(
        koneksi,
        laporanId,
        fotoPath,
        fotoLokasiPath
      );

      await koneksi.commit();

      res.status(201).json({
        success: true,
        message: 'Laporan berhasil disimpan.',
        id: laporanId,
        status,
        jenis_laporan: jenis
      });
    } catch (err) {
      if (koneksi) await koneksi.rollback();

      if (fotoPath) await hapusFotoLokal(fotoPath);
      if (fotoLokasiPath) {
        await hapusFotoLokal(fotoLokasiPath);
      }

      console.error('POST /api/laporan:', err);

      const pesan = err.message || 'Laporan gagal disimpan.';

      const statusCode =
        /wajib|tidak valid|tidak sesuai|tidak ditemukan|maksimal|format foto/i
          .test(pesan) ? 400 : 500;

      res.status(statusCode).json({
        success: false,
        message: pesan
      });
    } finally {
      if (koneksi) koneksi.release();
    }
  }
);

// ======================================================
// CIVITAS: EDIT LAPORAN
// ======================================================

app.put(
  '/api/laporan/:id',
  verifikasiToken,
  hanyaCivitas,
  async (req, res) => {
    const laporanId = Number(req.params.id);

    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID laporan tidak valid.'
      });
    }

    let fotoPathBaru = null;
    let fotoLokasiPathBaru = null;
    let koneksi;
    let fotoLama = null;
    let fotoLokasiLama = null;

    try {
      const payload = req.body || {};
      const jenis = payload.jenisLaporan;

      if (!validasiJenis(jenis)) {
        return res.status(400).json({
          success: false,
          message: 'Jenis laporan tidak valid.'
        });
      }

      if (
        !ambilNilai(payload.namaBarang) ||
        !ambilNilai(payload.kategori) ||
        !ambilNilai(payload.tanggalKejadian) ||
        !ambilNilai(payload.waktuKejadian) ||
        !ambilNilai(payload.lokasi) ||
        !ambilNilai(payload.ruangan) ||
        !ambilNilai(payload.kronologi) ||
        !ambilNilai(payload.ttdPelapor)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Lengkapi semua kolom wajib pada formulir.'
        });
      }

      if (
        jenis === 'temuan' &&
        (
          !ambilNilai(payload.deskripsi) ||
          !ambilNilai(payload.namaPamdal) ||
          !ambilNilai(payload.ttdPamdal)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: 'Deskripsi serta tanda tangan dan nama Pamdal wajib diisi untuk laporan penemuan.'
        });
      }

      koneksi = await db.getConnection();
      await koneksi.beginTransaction();

      const [rows] = await koneksi.query(
        `SELECT
            l.id_laporan,
            l.jenis_laporan,
            l.status,
            fb.foto_path AS foto_barang_path,
            fl.foto_path AS foto_lokasi_path
         FROM laporan l
         LEFT JOIN foto_laporan fb
           ON fb.laporan_id = l.id_laporan
           AND fb.jenis_foto = 'barang'
         LEFT JOIN foto_laporan fl
           ON fl.laporan_id = l.id_laporan
           AND fl.jenis_foto = 'lokasi'
         WHERE l.id_laporan = ?
           AND l.pengguna_id = ?
         LIMIT 1`,
        [laporanId, req.user.id]
      );

      const laporan = rows[0];

      if (!laporan) {
        await koneksi.rollback();

        return res.status(404).json({
          success: false,
          message: 'Laporan tidak ditemukan atau bukan milik akun ini.'
        });
      }

      const bolehEdit =
        laporan.jenis_laporan === 'hilang'
          ? laporan.status !== 'Dikembalikan'
          : laporan.status === 'Menunggu Penerimaan Barang';

      if (!bolehEdit) {
        await koneksi.rollback();

        return res.status(400).json({
          success: false,
          message: 'Laporan tidak dapat diedit karena statusnya sudah berubah.'
        });
      }

      await validasiPemilikCivitas(
        koneksi,
        req.user.id,
        payload.nomorIdentitas
      );

      const kategoriId = await ambilKategoriId(
        koneksi,
        payload.kategori
      );

      fotoLama = laporan.foto_barang_path;
      fotoLokasiLama = laporan.foto_lokasi_path;

      const fotoBarangMasuk = ambilNilai(payload.foto);
      const fotoLokasiMasuk = ambilNilai(
        payload.fotoLokasi
      );

      if (fotoBarangMasuk.startsWith('data:')) {
        fotoPathBaru = await simpanFotoDataUrl(
          fotoBarangMasuk
        );
      } else if (
        fotoBarangMasuk &&
        fotoLama &&
        fotoBarangMasuk.endsWith(fotoLama)
      ) {
        fotoPathBaru = fotoLama;
      }

      if (fotoLokasiMasuk.startsWith('data:')) {
        fotoLokasiPathBaru = await simpanFotoDataUrl(
          fotoLokasiMasuk
        );
      } else if (
        fotoLokasiMasuk &&
        fotoLokasiLama &&
        fotoLokasiMasuk.endsWith(fotoLokasiLama)
      ) {
        fotoLokasiPathBaru = fotoLokasiLama;
      }

      await koneksi.query(
        `UPDATE laporan
         SET kategori_id = ?,
             tanggal_kejadian = ?,
             waktu_kejadian = ?,
             lokasi = ?,
             ruangan = ?,
             detail_lokasi = ?,
             ttd_pelapor = ?,
             ttd_pamdal = ?
         WHERE id_laporan = ?
           AND pengguna_id = ?`,
        [
          kategoriId,
          payload.tanggalKejadian,
          payload.waktuKejadian,
          ambilNilai(payload.lokasi),
          ambilNilai(payload.ruangan),
          ambilNilai(payload.detailLokasi) || null,
          ambilNilai(payload.ttdPelapor),
          jenis === 'temuan'
            ? (ambilNilai(payload.ttdPamdal) || null)
            : null,
          laporanId,
          req.user.id
        ]
      );

      await simpanDetailDanSaksi(
        koneksi,
        laporanId,
        payload
      );

      await simpanFotoKeDatabase(
        koneksi,
        laporanId,
        fotoPathBaru,
        fotoLokasiPathBaru
      );

      await koneksi.commit();

      if (fotoLama && fotoLama !== fotoPathBaru) {
        await hapusFotoLokal(fotoLama);
      }

      if (
        fotoLokasiLama &&
        fotoLokasiLama !== fotoLokasiPathBaru
      ) {
        await hapusFotoLokal(fotoLokasiLama);
      }

      res.json({
        success: true,
        message: 'Laporan berhasil diperbarui.',
        id: laporanId,
        status: laporan.status,
        jenis_laporan: jenis
      });
    } catch (err) {
      if (koneksi) await koneksi.rollback();

      if (fotoPathBaru && fotoPathBaru !== fotoLama) {
        await hapusFotoLokal(fotoPathBaru);
      }

      if (
        fotoLokasiPathBaru &&
        fotoLokasiPathBaru !== fotoLokasiLama
      ) {
        await hapusFotoLokal(fotoLokasiPathBaru);
      }

      console.error('PUT /api/laporan/:id:', err);

      const pesan = err.message || 'Laporan gagal diperbarui.';

      const statusCode =
        /wajib|tidak valid|tidak sesuai|tidak ditemukan|maksimal|format foto/i
          .test(pesan) ? 400 : 500;

      res.status(statusCode).json({
        success: false,
        message: pesan
      });
    } finally {
      if (koneksi) koneksi.release();
    }
  }
);

// ======================================================
// CIVITAS: NOTIFIKASI
// ======================================================

app.get(
  '/api/notifikasi',
  verifikasiToken,
  hanyaCivitas,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT
            l.id_laporan,
            d.nama_barang,
            rs.status_baru,
            rs.keterangan,
            rs.waktu_perubahan
         FROM riwayat_status rs
         JOIN laporan l
           ON l.id_laporan = rs.laporan_id
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         WHERE l.pengguna_id = ?
           AND l.jenis_laporan = 'temuan'
           AND rs.status_baru = 'Dipublikasikan'
         ORDER BY rs.waktu_perubahan DESC`,
        [req.user.id]
      );

      res.json(rows.map(row => ({
        id: `${row.id_laporan}-${new Date(row.waktu_perubahan).getTime()}`,
        id_laporan: row.id_laporan,
        nama_barang: row.nama_barang,
        status: row.status_baru,
        pesan: `Barang temuan "${row.nama_barang}" telah diterima Pamdal dan berhasil dipublikasikan ke katalog.`,
        keterangan: row.keterangan,
        waktu: row.waktu_perubahan
      })));
    } catch (err) {
      console.error('GET /api/notifikasi:', err);

      res.status(500).json({
        success: false,
        message: 'Gagal mengambil notifikasi.'
      });
    }
  }
);

// ======================================================
// PAMDAL: LAPORAN MENUNGGU PENERIMAAN
// ======================================================

app.get(
  '/api/pamdal/laporan-menunggu',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT
            l.id_laporan,
            l.jenis_laporan,
            l.status,
            l.tanggal_kejadian,
            l.waktu_kejadian,
            l.lokasi,
            l.ruangan,
            l.detail_lokasi,
            l.dibuat_pada,
            p.nama_pengguna AS nama_penemu,
            d.nama_barang,
            d.merek_model,
            d.warna,
            d.deskripsi,
            d.kronologi,
            k.nama_kategori AS kategori,
            fb.foto_path AS foto_path,
            fl.foto_path AS foto_lokasi_path
         FROM laporan l
         JOIN pengguna p
           ON p.id_pengguna = l.pengguna_id
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         JOIN kategori_barang k
           ON k.id_kategori = l.kategori_id
         LEFT JOIN foto_laporan fb
           ON fb.laporan_id = l.id_laporan
           AND fb.jenis_foto = 'barang'
         LEFT JOIN foto_laporan fl
           ON fl.laporan_id = l.id_laporan
           AND fl.jenis_foto = 'lokasi'
         WHERE l.jenis_laporan = 'temuan'
           AND l.status = 'Menunggu Penerimaan Barang'
         ORDER BY l.dibuat_pada ASC`
      );

      res.json(rows.map(row => ({
        ...row,
        kode_laporan: `LF-T-${String(row.id_laporan).padStart(4, '0')}`,
        tanggal_lapor: row.dibuat_pada,
        foto_path: buatUrlFoto(req, row.foto_path),
        foto_lokasi_path: buatUrlFoto(req, row.foto_lokasi_path)
      })));
    } catch (err) {
      console.error(
        'GET /api/pamdal/laporan-menunggu:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal mengambil laporan yang menunggu penerimaan.'
      });
    }
  }
);

// ======================================================
// PAMDAL: KONFIRMASI PENERIMAAN BARANG
// ======================================================

app.put(
  '/api/pamdal/laporan/:id/konfirmasi',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    const laporanId = Number(req.params.id);

    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID laporan tidak valid.'
      });
    }

    let koneksi;

    try {
      koneksi = await db.getConnection();
      await koneksi.beginTransaction();

      const [rows] = await koneksi.query(
        `SELECT id_laporan, jenis_laporan, status
         FROM laporan
         WHERE id_laporan = ?
         FOR UPDATE`,
        [laporanId]
      );

      const laporan = rows[0];

      if (!laporan) {
        await koneksi.rollback();

        return res.status(404).json({
          success: false,
          message: 'Laporan tidak ditemukan.'
        });
      }

      if (
        laporan.jenis_laporan !== 'temuan' ||
        laporan.status !== 'Menunggu Penerimaan Barang'
      ) {
        await koneksi.rollback();

        return res.status(409).json({
          success: false,
          message: 'Laporan ini sudah diproses atau bukan laporan penemuan.'
        });
      }

      await koneksi.query(
        `UPDATE laporan
         SET status = 'Dipublikasikan',
             diterima_pamdal = 1,
             pamdal_penerima_id = ?,
             diterima_pada = NOW()
         WHERE id_laporan = ?`,
        [req.user.id_pamdal, laporanId]
      );

      await koneksi.query(
        `INSERT INTO riwayat_status
          (laporan_id, pamdal_id, status_sebelumnya,
           status_baru, keterangan)
         VALUES (?, ?, ?, ?, ?)`,
        [
          laporanId,
          req.user.id_pamdal,
          laporan.status,
          'Dipublikasikan',
          'Barang fisik telah diterima di Pos Pamdal.'
        ]
      );

      await koneksi.commit();

      res.json({
        success: true,
        message: 'Penerimaan berhasil dikonfirmasi. Laporan telah dipublikasikan.'
      });
    } catch (err) {
      if (koneksi) await koneksi.rollback();

      console.error(
        'PUT /api/pamdal/laporan/:id/konfirmasi:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal mengonfirmasi penerimaan barang.'
      });
    } finally {
      if (koneksi) koneksi.release();
    }
  }
);

// ======================================================
// PAMDAL: TOLAK LAPORAN
// ======================================================

app.put(
  '/api/pamdal/laporan/:id/tolak',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    const laporanId = Number(req.params.id);
    const alasan = ambilNilai(req.body?.alasan);

    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID laporan tidak valid.'
      });
    }

    if (alasan.length < 5 || alasan.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Alasan penolakan wajib diisi 5 sampai 500 karakter.'
      });
    }

    let koneksi;

    try {
      koneksi = await db.getConnection();
      await koneksi.beginTransaction();

      const [rows] = await koneksi.query(
        `SELECT id_laporan, jenis_laporan, status
         FROM laporan
         WHERE id_laporan = ?
         FOR UPDATE`,
        [laporanId]
      );

      const laporan = rows[0];

      if (!laporan) {
        await koneksi.rollback();

        return res.status(404).json({
          success: false,
          message: 'Laporan tidak ditemukan.'
        });
      }

      if (
        laporan.jenis_laporan !== 'temuan' ||
        laporan.status !== 'Menunggu Penerimaan Barang'
      ) {
        await koneksi.rollback();

        return res.status(409).json({
          success: false,
          message: 'Laporan ini sudah diproses atau bukan laporan penemuan.'
        });
      }

      await koneksi.query(
        `UPDATE laporan
         SET status = 'Ditolak',
             diterima_pamdal = 0,
             pamdal_penerima_id = ?
         WHERE id_laporan = ?`,
        [req.user.id_pamdal, laporanId]
      );

      await koneksi.query(
        `INSERT INTO riwayat_status
          (laporan_id, pamdal_id, status_sebelumnya,
           status_baru, keterangan)
         VALUES (?, ?, ?, ?, ?)`,
        [
          laporanId,
          req.user.id_pamdal,
          laporan.status,
          'Ditolak',
          alasan
        ]
      );

      await koneksi.commit();

      res.json({
        success: true,
        message: 'Laporan berhasil ditolak. Alasan penolakan telah disimpan.'
      });
    } catch (err) {
      if (koneksi) await koneksi.rollback();

      console.error(
        'PUT /api/pamdal/laporan/:id/tolak:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal menolak laporan.'
      });
    } finally {
      if (koneksi) koneksi.release();
    }
  }
);

// ======================================================
// PAMDAL: UBAH PROFIL
// ======================================================

app.put(
  '/api/profil',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    const nama = String(req.body.nama || '').trim();
    const nikNim = String(req.body.nikNim || '').trim();
    const noHp = String(req.body.noHp || '')
      .replace(/[\s-]/g, '');
    const email = String(req.body.email || '').trim();

    if (!nama || !nikNim) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap dan NIK / NIM wajib diisi.'
      });
    }

    if (noHp && !POLA_HP.test(noHp)) {
      return res.status(400).json({
        success: false,
        message: 'Format No HP tidak valid. Contoh: 081234567890.'
      });
    }

    if (email && !POLA_EMAIL.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Format email tidak valid.'
      });
    }

    const koneksi = await db.getConnection();

    try {
      await koneksi.beginTransaction();

      await koneksi.query(
        `UPDATE pengguna
         SET nama_pengguna = ?, email = ?
         WHERE id_pengguna = ?`,
        [nama, email || null, req.user.id]
      );

      await koneksi.query(
        `UPDATE pamdal
         SET nomor_petugas = ?, telepon = ?
         WHERE id_pamdal = ?`,
        [nikNim, noHp || null, req.user.id_pamdal]
      );

      await koneksi.commit();

      res.json({
        success: true,
        message: 'Profil berhasil diperbarui.',
        user: {
          id: req.user.id,
          nama,
          nikNim,
          noHp,
          email
        }
      });
    } catch (err) {
      await koneksi.rollback();

      if (err.code === 'ER_DUP_ENTRY') {
        const pesan = String(err.message).includes('email')
          ? 'Email sudah dipakai akun lain.'
          : 'NIK / NIM sudah dipakai akun lain.';

        return res.status(409).json({
          success: false,
          message: pesan
        });
      }

      console.error(err);

      res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan server'
      });
    } finally {
      koneksi.release();
    }
  }
);

// ======================================================
// SEMUA ROLE: UBAH PASSWORD
// ======================================================

app.put(
  '/api/ubah-password',
  verifikasiToken,
  async (req, res) => {
    try {
      const { lama, baru } = req.body;

      if (!lama || !baru) {
        return res.status(400).json({
          success: false,
          message: 'Semua kolom kata sandi wajib diisi.'
        });
      }

      if (String(baru).length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Kata sandi baru minimal 6 karakter.'
        });
      }

      if (baru === lama) {
        return res.status(400).json({
          success: false,
          message: 'Kata sandi baru tidak boleh sama dengan yang lama.'
        });
      }

      const [rows] = await db.query(
        `SELECT password
         FROM pengguna
         WHERE id_pengguna = ?
           AND aktif = 1`,
        [req.user.id]
      );

      if (!rows[0]) {
        return res.status(404).json({
          success: false,
          message: 'Akun tidak ditemukan.'
        });
      }

      const cocok = await bcrypt.compare(
        lama,
        rows[0].password
      );

      if (!cocok) {
        return res.status(400).json({
          success: false,
          message: 'Kata sandi lama salah.'
        });
      }

      const hash = await bcrypt.hash(baru, 12);

      await db.query(
        `UPDATE pengguna
         SET password = ?
         WHERE id_pengguna = ?`,
        [hash, req.user.id]
      );

      res.json({
        success: true,
        message: 'Kata sandi berhasil diubah. Gunakan kata sandi baru saat login berikutnya.'
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan server'
      });
    }
  }
);

// ======================================================
// PAMDAL: DAFTAR LAPORAN BARANG HILANG
// ======================================================

app.get(
  '/api/pamdal/laporan-hilang',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT
            l.id_laporan,
            l.status,
            l.tanggal_kejadian,
            l.lokasi,
            p.nama_pengguna,
            d.nama_barang,
            k.nama_kategori,
            (SELECT foto_path
             FROM foto_laporan f
             WHERE f.laporan_id = l.id_laporan
               AND f.jenis_foto = 'barang'
             LIMIT 1) AS foto_path
         FROM laporan l
         JOIN pengguna p
           ON p.id_pengguna = l.pengguna_id
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         JOIN kategori_barang k
           ON k.id_kategori = l.kategori_id
         WHERE l.jenis_laporan = 'hilang'
                     AND l.status = 'Dipublikasikan'
         ORDER BY l.dibuat_pada DESC`
      );

      res.json(rows.map(row => ({
        idDb: row.id_laporan,
        id: `LF-H-${String(row.id_laporan).padStart(4, '0')}`,
        nama: row.nama_barang,
        kategori: row.nama_kategori,
        lokasi: row.lokasi,
        tanggal: new Date(
          row.tanggal_kejadian
        ).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
        pelapor: row.nama_pengguna,
        status: row.status === 'Dipublikasikan'
          ? 'Aktif'
          : row.status,
        foto: buatUrlFoto(req, row.foto_path)
      })));
    } catch (err) {
      console.error(
        'GET /api/pamdal/laporan-hilang:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal mengambil laporan kehilangan.'
      });
    }
  }
);

// ======================================================
// PAMDAL: DAFTAR LAPORAN BARANG TEMUAN
// ======================================================

app.get(
  '/api/pamdal/laporan-temuan',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT
            l.id_laporan,
            l.status,
            l.tanggal_kejadian,
            l.lokasi,
            p.nama_pengguna,
            d.nama_barang,
            k.nama_kategori,
            (SELECT foto_path
             FROM foto_laporan f
             WHERE f.laporan_id = l.id_laporan
               AND f.jenis_foto = 'barang'
             LIMIT 1) AS foto_path
         FROM laporan l
         JOIN pengguna p
           ON p.id_pengguna = l.pengguna_id
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         JOIN kategori_barang k
           ON k.id_kategori = l.kategori_id
         WHERE l.jenis_laporan = 'temuan'
           AND l.status IN (
             'Menunggu Penerimaan Barang',
             'Dipublikasikan',
             'Dikembalikan'
           )
         ORDER BY l.dibuat_pada DESC`
      );

      res.json(rows.map(row => ({
        idDb: row.id_laporan,
        id: `LF-T-${String(row.id_laporan).padStart(4, '0')}`,
        nama: row.nama_barang,
        kategori: row.nama_kategori,
        lokasi: row.lokasi,
        tanggal: new Date(
          row.tanggal_kejadian
        ).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
        penemu: row.nama_pengguna,
        status: row.status === 'Menunggu Penerimaan Barang'
          ? 'Menunggu Penerimaan'
          : row.status,
        foto: buatUrlFoto(req, row.foto_path)
      })));
    } catch (err) {
      console.error(
        'GET /api/pamdal/laporan-temuan:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal mengambil laporan temuan.'
      });
    }
  }
);

// ======================================================
// PAMDAL: MEMBUAT LAPORAN PENEMUAN SENDIRI
// ======================================================

app.post(
  '/api/pamdal/laporan-temuan',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    let fotoPath = null;
    let koneksi;

    try {
      const payload = req.body || {};

      const wajib = [
        'namaPelapor',
        'nomorIdentitas',
        'telepon',
        'namaBarang',
        'kategori',
        'tanggalKejadian',
        'waktuKejadian',
        'lokasi',
        'ruangan',
        'deskripsi',
        'kronologi',
        'ttdPelapor',
        'namaPamdal',
        'ttdPamdal'
      ];

      const kosong = wajib.find(
        field => !ambilNilai(payload[field])
      );

      if (kosong) {
        return res.status(400).json({
          success: false,
          message: 'Lengkapi semua kolom wajib pada formulir.'
        });
      }

      fotoPath = await simpanFotoDataUrl(payload.foto);

      koneksi = await db.getConnection();
      await koneksi.beginTransaction();

      const kategoriId = await ambilKategoriId(
        koneksi,
        payload.kategori
      );

      const status = 'Menunggu Penerimaan Barang';

      const [insertLaporan] = await koneksi.query(
        `INSERT INTO laporan
          (pengguna_id, kategori_id, jenis_laporan,
           status, tanggal_kejadian, waktu_kejadian,
           lokasi, ruangan, detail_lokasi, ttd_pelapor,
           diterima_pamdal, ttd_pamdal)
         VALUES (?, ?, 'temuan', ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          req.user.id,
          kategoriId,
          status,
          payload.tanggalKejadian,
          payload.waktuKejadian,
          ambilNilai(payload.lokasi),
          ambilNilai(payload.ruangan),
          ambilNilai(payload.detailLokasi) || null,
          ambilNilai(payload.ttdPelapor),
          ambilNilai(payload.ttdPamdal)
        ]
      );

      const laporanId = insertLaporan.insertId;

      await simpanDetailDanSaksi(
        koneksi,
        laporanId,
        payload
      );

      // Foto dari form Pamdal disimpan sebagai foto barang.
      await simpanFotoKeDatabase(
        koneksi,
        laporanId,
        fotoPath,
        null
      );

      await koneksi.commit();

      res.status(201).json({
        success: true,
        message: 'Laporan penemuan berhasil dibuat. Konfirmasi penerimaan barang di menu Konfirmasi Penerimaan.',
        id: laporanId,
        status,
        jenis_laporan: 'temuan'
      });
    } catch (err) {
      if (koneksi) await koneksi.rollback();

      if (fotoPath) await hapusFotoLokal(fotoPath);

      console.error(
        'POST /api/pamdal/laporan-temuan:',
        err
      );

      const pesan = err.message || 'Laporan gagal disimpan.';

      const statusCode =
        /wajib|tidak valid|maksimal|format foto/i
          .test(pesan) ? 400 : 500;

      res.status(statusCode).json({
        success: false,
        message: pesan
      });
    } finally {
      if (koneksi) koneksi.release();
    }
  }
);

// ======================================================
// PAMDAL: DAFTAR BARANG TEMUAN YANG SUDAH DIPUBLIKASIKAN
// ======================================================

app.get(
  '/api/pamdal/barang-temuan',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT
            l.id_laporan,
            l.status,
            l.tanggal_kejadian,
            l.waktu_kejadian,
            l.lokasi,
            l.ruangan,
            l.detail_lokasi,
            l.dibuat_pada,
            p.nama_pengguna AS nama_penemu,
            d.nama_barang,
            d.merek_model,
            d.warna,
            d.deskripsi,
            k.nama_kategori AS kategori,
            f.foto_path
         FROM laporan l
         JOIN pengguna p
           ON p.id_pengguna = l.pengguna_id
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         JOIN kategori_barang k
           ON k.id_kategori = l.kategori_id
         LEFT JOIN foto_laporan f
           ON f.laporan_id = l.id_laporan
           AND f.jenis_foto = 'barang'
         WHERE l.jenis_laporan = 'temuan'
           AND l.status = 'Dipublikasikan'
         ORDER BY l.dibuat_pada DESC`
      );

      res.json(rows.map(row => ({
        ...row,
        kode_laporan: `LF-T-${String(row.id_laporan).padStart(4, '0')}`,
        foto_path: buatUrlFoto(req, row.foto_path)
      })));
    } catch (err) {
      console.error(
        'GET /api/pamdal/barang-temuan:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal mengambil daftar barang temuan.'
      });
    }
  }
);

// ======================================================
// PAMDAL: PENGAMBILAN BARANG / DIKEMBALIKAN
// ======================================================

app.put(
  '/api/pamdal/laporan/:id/dikembalikan',
  verifikasiToken,
  hanyaPamdal,
  async (req, res) => {
    const laporanId = Number(req.params.id);

    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID laporan tidak valid.'
      });
    }

    const pengambil = ambilNilai(req.body?.pengambil);
    const nik = ambilNilai(req.body?.nik);
    const catatan = ambilNilai(req.body?.catatan);

    if (!pengambil || !nik) {
      return res.status(400).json({
        success: false,
        message: 'Nama dan nomor identitas pengambil wajib diisi.'
      });
    }

    let koneksi;

    try {
      koneksi = await db.getConnection();
      await koneksi.beginTransaction();

      const [rows] = await koneksi.query(
        `SELECT
            l.id_laporan,
            l.jenis_laporan,
            l.status,
            d.nama_barang
         FROM laporan l
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         WHERE l.id_laporan = ?
         FOR UPDATE`,
        [laporanId]
      );

      const laporan = rows[0];

      if (!laporan) {
        await koneksi.rollback();

        return res.status(404).json({
          success: false,
          message: 'Laporan tidak ditemukan.'
        });
      }

      if (
        laporan.jenis_laporan !== 'temuan' ||
        laporan.status !== 'Dipublikasikan'
      ) {
        await koneksi.rollback();

        return res.status(409).json({
          success: false,
          message: 'Barang ini tidak bisa diambil (belum dipublikasikan atau sudah dikembalikan).'
        });
      }

      const keterangan =
        `Barang diambil oleh ${pengambil} (${nik}).` +
        (catatan ? ` Catatan: ${catatan}` : '');

      await koneksi.query(
        `UPDATE laporan
         SET status = 'Dikembalikan'
         WHERE id_laporan = ?`,
        [laporanId]
      );

      await koneksi.query(
        `INSERT INTO riwayat_status
          (laporan_id, pamdal_id, status_sebelumnya,
           status_baru, keterangan)
         VALUES (?, ?, ?, ?, ?)`,
        [
          laporanId,
          req.user.id_pamdal,
          laporan.status,
          'Dikembalikan',
          keterangan
        ]
      );

      // Tutup juga laporan kehilangan milik pengambil
      // jika identitas dan nama barang sesuai.
      const [hilang] = await koneksi.query(
        `SELECT l.id_laporan, l.status
         FROM laporan l
         JOIN detail_barang d
           ON d.laporan_id = l.id_laporan
         JOIN civitas_kampus c
           ON c.pengguna_id = l.pengguna_id
         WHERE l.jenis_laporan = 'hilang'
           AND l.status = 'Dipublikasikan'
           AND c.nomor_identitas = ?
           AND (
             LOWER(d.nama_barang)
               LIKE CONCAT('%', LOWER(?), '%')
             OR LOWER(?)
               LIKE CONCAT('%', LOWER(d.nama_barang), '%')
           )
         FOR UPDATE`,
        [nik, laporan.nama_barang, laporan.nama_barang]
      );

      for (const item of hilang) {
        await koneksi.query(
          `UPDATE laporan
           SET status = 'Dikembalikan'
           WHERE id_laporan = ?`,
          [item.id_laporan]
        );

        await koneksi.query(
          `INSERT INTO riwayat_status
            (laporan_id, pamdal_id, status_sebelumnya,
             status_baru, keterangan)
           VALUES (?, ?, ?, ?, ?)`,
          [
            item.id_laporan,
            req.user.id_pamdal,
            item.status,
            'Dikembalikan',
            'Barang sudah diambil pemilik di Pos Pamdal.'
          ]
        );
      }

      await koneksi.commit();

      res.json({
        success: true,
        message: 'Pengambilan berhasil disimpan. Postingan barang dihapus dari katalog publik.',
        laporan_hilang_ditutup: hilang.length
      });
    } catch (err) {
      if (koneksi) await koneksi.rollback();

      console.error(
        'PUT /api/pamdal/laporan/:id/dikembalikan:',
        err
      );

      res.status(500).json({
        success: false,
        message: 'Gagal menyimpan pengambilan barang.'
      });
    } finally {
      if (koneksi) koneksi.release();
    }
  }
);

// ======================================================
// JALANKAN SERVER
// ======================================================
app.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});
