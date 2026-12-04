/**
 * KANSA — TITIK MASUK SERVER
 * --------------------------------------------------------------
 * File ini hanya merakit aplikasi:
 *   1. pengaman dasar (header keamanan, CSP)
 *   2. menyajikan folder public/ (website) dan uploads/ (foto)
 *   3. mendaftarkan semua rute API dari src/routes/
 *   4. memeriksa koneksi database saat server menyala
 * Logika bisnis ada di src/routes dan src/services.
 */
require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const { pool } = require('./src/config/db');
const { wajibLogin } = require('./src/middleware/auth');
const { langgan } = require('./src/services/realtime');
const { DIR: UPLOAD_DIR } = require('./src/middleware/upload');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' data:; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; " +
      "font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
  });
  next();
});

app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: '7d',
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  }),
);
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./src/routes/auth'));
app.get('/api/foto/:id', require('./src/middleware/upload').sajiFoto);
app.get('/api/events', wajibLogin, langgan);
app.use('/api/penjual', require('./src/routes/penjual'));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api', require('./src/routes/pembeli'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan' }));

app.use((err, req, res, next) => {
  if (err.name === 'MulterError')
    return res.status(400).json({
      error: err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB' : 'Gagal mengunggah foto',
    });
  if (err.type === 'entity.parse.failed')
    return res.status(400).json({ error: 'Format data tidak valid' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server' });
});

const PORT = parseInt(process.env.PORT || '3000', 10);
async function start() {
  try {
    await pool.query('SELECT 1');
    const { rows } = await pool
      .query(
        "SELECT to_regclass('public.users') AS t, (SELECT COUNT(*) FROM users WHERE role='admin') AS admin",
      )
      .catch(() => ({ rows: [{ t: null }] }));
    if (!rows[0].t) console.warn('\n[KANSA] Tabel belum ada. Jalankan: npm run db:init\n');
    else if (!rows[0].admin)
      console.warn('\n[KANSA] Belum ada akun admin. Buat dengan: npm run buat-admin\n');
  } catch (e) {
    console.error(
      '\n[KANSA] Gagal terhubung ke PostgreSQL:',
      e.message,
      '\n        Periksa pengaturan DB_* di file .env\n',
    );
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`KANSA berjalan di http://localhost:${PORT}`));
}

module.exports = app;

if (require.main === module) start();
