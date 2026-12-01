/**
 * AUTENTIKASI & HAK AKSES
 *   - tandai()    : menerbitkan cookie login (JWT, httpOnly, 12 jam)
 *   - wajibLogin  : middleware — tolak jika belum login / akun disuspend
 *   - peran(...)  : middleware — batasi rute untuk peran tertentu
 *                   (admin | penjual | pembeli)
 */
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { HttpError, wrap } = require('../utils/helper');

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32 || SECRET.startsWith('GANTI_')) {
  console.error(
    '\n[KANSA] JWT_SECRET belum diisi dengan benar di file .env (minimal 32 karakter acak).\n' +
      "        Buat dengan: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"\n",
  );
  process.exit(1);
}

const NAMA_COOKIE = 'kansa_token';

function tandai(res, user) {
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '12h' });
  res.cookie(NAMA_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: 12 * 3600 * 1000,
  });
}
const hapus = (res) => res.clearCookie(NAMA_COOKIE);

const publik = (u) => ({
  id: u.id,
  role: u.role,
  nama: u.nama,
  nim: u.nim,
  email: u.email,
  username: u.username,
});

const wajibLogin = wrap(async (req, res, next) => {
  const token = req.cookies && req.cookies[NAMA_COOKIE];
  if (!token) throw new HttpError(401, 'Silakan login terlebih dahulu');
  let payload;
  try {
    payload = jwt.verify(token, SECRET);
  } catch {
    hapus(res);
    throw new HttpError(401, 'Sesi berakhir, silakan login kembali');
  }
  const { rows } = await pool.query('SELECT * FROM users WHERE id=$1', [payload.id]);
  const u = rows[0];
  if (!u) {
    hapus(res);
    throw new HttpError(401, 'Akun tidak ditemukan');
  }
  if (u.status !== 'aktif') {
    hapus(res);
    throw new HttpError(403, 'Akun Anda sedang dinonaktifkan. Hubungi admin kantin.');
  }
  req.user = u;
  next();
});

const peran =
  (...daftar) =>
  (req, res, next) =>
    daftar.includes(req.user.role)
      ? next()
      : next(new HttpError(403, 'Anda tidak memiliki akses ke fitur ini'));

module.exports = { tandai, hapus, publik, wajibLogin, peran };
