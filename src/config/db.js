/**
 * KONEKSI DATABASE (PostgreSQL)
 * Membaca pengaturan DB_* dari file .env, lalu menyediakan:
 *   - pool        : koneksi bersama untuk menjalankan query
 *   - catat()     : menulis satu baris ke tabel audit_log
 *   - pengaturan(): membaca tabel settings (biaya layanan, fee, lokasi)
 * Zona waktu koneksi dikunci ke Asia/Jakarta.
 */
require('dotenv').config();
const { Pool, types } = require('pg');

types.setTypeParser(20, (v) => parseInt(v, 10)); // COUNT/SUM -> number
types.setTypeParser(1082, (v) => v); // DATE -> 'YYYY-MM-DD'

const base = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'kansa',
    };

const pool = new Pool({ ...base, options: '-c timezone=Asia/Jakarta', max: 10 });

async function catat(userId, aksi, detail = {}, db = pool) {
  await db.query('INSERT INTO audit_log (user_id, aksi, detail) VALUES ($1,$2,$3)', [
    userId,
    aksi,
    JSON.stringify(detail),
  ]);
}

async function pengaturan(db = pool) {
  const { rows } = await db.query('SELECT kunci, nilai FROM settings');
  const s = Object.fromEntries(rows.map((r) => [r.kunci, r.nilai]));
  return {
    biaya_layanan_persen: Number(s.biaya_layanan_persen ?? 2),
    fee_penjualan_persen: Number(s.fee_penjualan_persen ?? 2),
    lokasi_pengambilan: s.lokasi_pengambilan || 'Kantin Teknik UNESA',
  };
}

module.exports = { pool, catat, pengaturan };
