const bcrypt = require('bcryptjs');
const db = require('./db');

// Dipakai: node seed-pamdal.js <password-pamdal1> <password-pamdal2> <password-pamdal3>
const passwords = process.argv.slice(2);

const akun = [
  { username: 'pamdal1', lama: 'pamdal01', nama: 'Pamdal 1', email: 'pamdal1@kampus.ac.id', nomor: 'SIM-PMD-001' },
  { username: 'pamdal2', lama: 'pamdal02', nama: 'Pamdal 2', email: 'pamdal2@kampus.ac.id', nomor: 'SIM-PMD-002' },
  { username: 'pamdal3', lama: null,       nama: 'Pamdal 3', email: 'pamdal3@kampus.ac.id', nomor: 'SIM-PMD-003' },
];

async function main() {
  if (passwords.length !== 3) {
    console.log('Cara pakai: node seed-pamdal.js <password1> <password2> <password3>');
    process.exit(1);
  }

  for (let i = 0; i < akun.length; i++) {
    const a = akun[i];
    const hash = await bcrypt.hash(passwords[i], 12);

    // Akun demo lama (pamdal01, pamdal02) diganti namanya supaya data lamanya tetap terpakai
    if (a.lama) {
      await db.query('UPDATE pengguna SET username = ? WHERE username = ?', [a.username, a.lama]);
    }

    const [ada] = await db.query('SELECT id_pengguna FROM pengguna WHERE username = ?', [a.username]);
    let idPengguna;

    if (ada.length > 0) {
      idPengguna = ada[0].id_pengguna;
      await db.query(
        "UPDATE pengguna SET password = ?, role = 'pamdal', aktif = 1 WHERE id_pengguna = ?",
        [hash, idPengguna]
      );
    } else {
      const [hasil] = await db.query(
        "INSERT INTO pengguna (username, password, nama_pengguna, email, role) VALUES (?, ?, ?, ?, 'pamdal')",
        [a.username, hash, a.nama, a.email]
      );
      idPengguna = hasil.insertId;
    }

    const [adaPamdal] = await db.query('SELECT id_pamdal FROM pamdal WHERE pengguna_id = ?', [idPengguna]);
    if (adaPamdal.length === 0) {
      await db.query('INSERT INTO pamdal (pengguna_id, nomor_petugas) VALUES (?, ?)', [idPengguna, a.nomor]);
    }

    console.log(`Akun siap: ${a.username}`);
  }

  // Selain 3 akun di atas, akun pamdal lain dinonaktifkan
  await db.query(
    "UPDATE pengguna SET aktif = 0 WHERE role = 'pamdal' AND username NOT IN ('pamdal1', 'pamdal2', 'pamdal3')"
  );

  console.log('Selesai. Hanya pamdal1, pamdal2, pamdal3 yang aktif.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});