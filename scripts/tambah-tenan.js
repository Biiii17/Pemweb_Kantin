/**
 * TAMBAH TENAN OTOMATIS (massal) dari file JSON
 * --------------------------------------------------------------
 * Membuat akun penjual + data tenan + menu sekaligus.
 *
 *   npm run tambah-tenan                      -> membaca db/data-tenan.json
 *   npm run tambah-tenan -- lokasi/file.json  -> membaca file lain
 *
 * Aman dijalankan berulang: tenan yang username / nomor lapaknya sudah ada akan DILEWATI.
 * Password yang tidak diisi di file akan dibuat acak dan ditampilkan SEKALI di layar.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool, catat } = require('../src/config/db');

const KATEGORI = ['Makanan', 'Minuman', 'Camilan'];
const USERNAME = /^[a-z0-9._-]{4,30}$/;

const teks = (v, min, max) =>
  typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const bulat = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

/** Periksa satu tenan; kembalikan daftar pesan kesalahan (kosong = valid). */
function periksa(t, no) {
  const salah = [];
  const tambah = (msg) => salah.push(`Tenan #${no}: ${msg}`);
  if (!bulat(t.nomor_lapak, 1, 999)) tambah('"nomor_lapak" harus angka 1–999');
  if (!teks(t.nama, 2, 100)) tambah('"nama" wajib diisi (2–100 karakter)');
  if (t.deskripsi != null && !teks(String(t.deskripsi), 0, 200))
    tambah('"deskripsi" maksimal 200 karakter');
  if (t.pemilik != null && !teks(t.pemilik, 2, 100)) tambah('"pemilik" 2–100 karakter');
  if (typeof t.username !== 'string' || !USERNAME.test(t.username.trim().toLowerCase()))
    tambah('"username" 4–30 karakter: huruf kecil, angka, titik, strip, underscore');
  if (
    t.password &&
    (typeof t.password !== 'string' || t.password.length < 8 || t.password.length > 72)
  )
    tambah('"password" 8–72 karakter (atau hapus agar dibuat otomatis)');
  (t.menu || []).forEach((m, i) => {
    const ket = `menu #${i + 1}`;
    if (!teks(m.nama, 2, 100)) tambah(`${ket}: "nama" wajib diisi`);
    if (!bulat(m.harga, 100, 10000000))
      tambah(`${ket} (${m.nama}): "harga" harus angka bulat ≥ 100, tanpa titik/koma`);
    if (m.kategori && !KATEGORI.includes(m.kategori))
      tambah(`${ket} (${m.nama}): "kategori" harus ${KATEGORI.join(' / ')}`);
  });
  return salah;
}

const buatPassword = () => crypto.randomBytes(9).toString('base64url'); // 12 karakter acak

(async () => {
  const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'db', 'data-tenan.json'));
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(
      `Gagal membaca ${file}\n  ${e.message}\n  (Periksa tanda koma, kurung, dan tanda kutip di file JSON.)`,
    );
    process.exit(1);
  }
  if (!Array.isArray(data.tenan) || !data.tenan.length) {
    console.error('File harus berisi daftar "tenan" yang tidak kosong.');
    process.exit(1);
  }

  // 1) periksa SEMUA data dulu — kalau ada yang salah, tidak ada yang dibuat
  let salah = data.tenan.flatMap((t, i) => periksa(t, i + 1));
  const lapak = data.tenan.map((t) => t.nomor_lapak);
  const user = data.tenan.map((t) => String(t.username).toLowerCase());
  if (new Set(lapak).size !== lapak.length) salah.push('Ada nomor_lapak yang sama di dalam file.');
  if (new Set(user).size !== user.length) salah.push('Ada username yang sama di dalam file.');
  if (salah.length) {
    console.error('Data belum benar, tidak ada yang dibuat:\n - ' + salah.join('\n - '));
    process.exit(1);
  }

  // 2) buat satu per satu
  const hasil = [];
  for (const t of data.tenan) {
    const username = t.username.trim().toLowerCase();
    const bentrok = await pool.query(
      `SELECT (SELECT COUNT(*) FROM users WHERE lower(username) = $1) AS u,
              (SELECT COUNT(*) FROM tenants WHERE nomor_lapak = $2) AS l`,
      [username, t.nomor_lapak],
    );
    if (bentrok.rows[0].u > 0 || bentrok.rows[0].l > 0) {
      hasil.push({
        lapak: t.nomor_lapak,
        nama: t.nama,
        username,
        status:
          bentrok.rows[0].u > 0
            ? 'DILEWATI (username sudah ada)'
            : 'DILEWATI (nomor lapak sudah dipakai)',
      });
      continue;
    }
    const password = t.password || buatPassword();
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const {
        rows: [u],
      } = await db.query(
        "INSERT INTO users (role, nama, username, password_hash) VALUES ('penjual',$1,$2,$3) RETURNING id",
        [(t.pemilik || `Pemilik ${t.nama}`).trim(), username, await bcrypt.hash(password, 10)],
      );
      const {
        rows: [tn],
      } = await db.query(
        'INSERT INTO tenants (user_id, nomor_lapak, nama, deskripsi) VALUES ($1,$2,$3,$4) RETURNING id',
        [u.id, t.nomor_lapak, t.nama.trim(), String(t.deskripsi || '').trim()],
      );
      for (const m of t.menu || [])
        await db.query(
          'INSERT INTO menus (tenant_id, nama, deskripsi, harga, kategori) VALUES ($1,$2,$3,$4,$5)',
          [
            tn.id,
            m.nama.trim(),
            String(m.deskripsi || '').trim(),
            m.harga,
            m.kategori || 'Makanan',
          ],
        );
      await catat(
        null,
        'tenan.buat_massal',
        {
          tenan_id: tn.id,
          nama: t.nama,
          lapak: t.nomor_lapak,
          username,
          menu: (t.menu || []).length,
        },
        db,
      );
      await db.query('COMMIT');
      hasil.push({
        lapak: t.nomor_lapak,
        nama: t.nama,
        username,
        password: t.password ? '(sesuai file)' : password,
        menu: (t.menu || []).length,
        status: 'DIBUAT',
      });
    } catch (e) {
      await db.query('ROLLBACK').catch(() => {});
      hasil.push({ lapak: t.nomor_lapak, nama: t.nama, username, status: 'GAGAL: ' + e.message });
    } finally {
      db.release();
    }
  }

  // 3) laporan
  console.log('\nHASIL:\n');
  for (const h of hasil) {
    console.log(`Lapak ${h.lapak} · ${h.nama}  →  ${h.status}`);
    if (h.status === 'DIBUAT')
      console.log(`    username: ${h.username}    password: ${h.password}    menu: ${h.menu}`);
  }
  if (hasil.some((h) => h.status === 'DIBUAT' && h.password !== '(sesuai file)'))
    console.log(
      '\n⚠  CATAT password di atas SEKARANG. Tidak akan ditampilkan lagi.\n   (Jika lupa: Admin → Tenan → Edit → isi "Reset password".)',
    );
  await pool.end();
})().catch(async (e) => {
  console.error('Terjadi kesalahan:', e.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
