/**
 * RUTE /api/auth — registrasi, login, logout, profil, ganti password
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { tandai, hapus, publik, wajibLogin } = require('../middleware/auth');
const {
  HttpError,
  wrap,
  str,
  cekPassword,
  adaDuplikat,
  pembatasGagal,
} = require('../utils/helper');

const r = express.Router();
const batasLogin = pembatasGagal(8, 200, 15 * 60 * 1000);
const DOMAIN = (process.env.EMAIL_DOMAIN || 'unesa.ac.id').toLowerCase().replace(/^@/, '');
const HASH_PALSU = bcrypt.hashSync('kansa-timing-guard', 10);

const emailUnesa = (e) => e.endsWith('@' + DOMAIN) || e.endsWith('.' + DOMAIN);

r.post(
  '/daftar',
  wrap(async (req, res) => {
    const nama = str(req.body.nama, 2, 100, 'Nama lengkap');
    const nim = String(req.body.nim || '').trim();
    if (!/^\d{8,14}$/.test(nim)) throw new HttpError(400, 'NIM harus berupa angka 8–14 digit');
    const email = str(req.body.email, 5, 150, 'Email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !emailUnesa(email))
      throw new HttpError(
        400,
        `Registrasi wajib menggunakan email UNESA (@${DOMAIN} atau @mhs.${DOMAIN})`,
      );
    const password = cekPassword(req.body.password);
    if (password !== req.body.konfirmasi)
      throw new HttpError(400, 'Konfirmasi password tidak sama');
    const hash = await bcrypt.hash(password, 10);
    try {
      await pool.query(
        `INSERT INTO users (role, nama, nim, email, password_hash) VALUES ('pembeli',$1,$2,$3,$4)`,
        [nama, nim, email, hash],
      );
    } catch (e) {
      if (adaDuplikat(e))
        throw new HttpError(
          409,
          String(e.constraint).includes('nim') ? 'NIM sudah terdaftar' : 'Email sudah terdaftar',
        );
      throw e;
    }
    res.status(201).json({ ok: true });
  }),
);

r.post(
  '/login',
  wrap(async (req, res) => {
    const id = String(req.body.id || '').trim();
    batasLogin.cek(req.ip, id.toLowerCase());
    const password = String(req.body.password || '');
    if (!id || !password) throw new HttpError(400, 'NIM/username dan password wajib diisi');
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE nim=$1 OR lower(username)=lower($1)',
      [id],
    );
    const u = rows[0];
    const cocok = await bcrypt.compare(password, u ? u.password_hash : HASH_PALSU);
    if (!u || !cocok) {
      batasLogin.gagal(req.ip, id.toLowerCase());
      throw new HttpError(401, 'NIM/username atau password salah');
    }
    batasLogin.ok(req.ip, id.toLowerCase());
    if (u.status !== 'aktif')
      throw new HttpError(403, 'Akun Anda sedang dinonaktifkan. Hubungi admin kantin.');
    tandai(res, u);
    res.json({ user: publik(u) });
  }),
);

r.post('/logout', (req, res) => {
  hapus(res);
  res.json({ ok: true });
});

r.get('/me', wajibLogin, (req, res) => res.json({ user: publik(req.user) }));

r.post(
  '/ganti-password',
  wajibLogin,
  wrap(async (req, res) => {
    const lama = String(req.body.lama || '');
    const baru = cekPassword(req.body.baru);
    if (baru !== req.body.konfirmasi)
      throw new HttpError(400, 'Konfirmasi password baru tidak sama');
    if (!(await bcrypt.compare(lama, req.user.password_hash)))
      throw new HttpError(400, 'Password lama salah');
    await pool.query('UPDATE users SET password_hash=$1 WHERE id=$2', [
      await bcrypt.hash(baru, 10),
      req.user.id,
    ]);
    res.json({ ok: true });
  }),
);

module.exports = r;
