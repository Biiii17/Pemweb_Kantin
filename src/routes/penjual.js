/**
 * RUTE /api/penjual — hanya untuk peran penjual
 *   Toko     : GET/PUT /toko
 *   Menu     : GET/POST/PUT/DELETE /menu
 *   Pesanan  : GET /pesanan, POST /pesanan/verifikasi, /:id/selesai, /:id/diambil
 *   Laporan  : GET /laporan, /laporan.csv
 */
const express = require('express');
const { pool } = require('../config/db');
const { wajibLogin, peran } = require('../middleware/auth');
const { kirim } = require('../services/realtime');
const { ambilPesanan } = require('../services/pesanan');
const { upload, urlFoto, hapusFoto } = require('../middleware/upload');
const { laporan } = require('../services/laporan');
const { HttpError, wrap, str, strOpsional, int, csv } = require('../utils/helper');

const r = express.Router();
r.use(wajibLogin, peran('penjual'));

r.use(
  wrap(async (req, res, next) => {
    const { rows } = await pool.query('SELECT * FROM tenants WHERE user_id=$1', [req.user.id]);
    if (!rows[0])
      throw new HttpError(404, 'Data tenan untuk akun ini belum dibuat. Hubungi admin.');
    req.tenan = rows[0];
    next();
  }),
);

// ---------- Toko ----------
r.get('/toko', (req, res) => res.json({ tenan: req.tenan }));

r.put(
  '/toko',
  upload.single('foto'),
  wrap(async (req, res) => {
    const t = req.tenan;
    const nama = str(req.body.nama ?? t.nama, 2, 100, 'Nama tenan');
    const deskripsi = strOpsional(req.body.deskripsi ?? t.deskripsi, 200, 'Deskripsi');
    const buka =
      req.body.buka === undefined ? t.buka : req.body.buka === 'true' || req.body.buka === true;
    const foto = req.file ? urlFoto(req.file) : t.foto;
    const {
      rows: [baru],
    } = await pool.query(
      'UPDATE tenants SET nama=$1, deskripsi=$2, buka=$3, foto=$4 WHERE id=$5 RETURNING *',
      [nama, deskripsi, buka, foto, t.id],
    );
    if (req.file) hapusFoto(t.foto);
    res.json({ tenan: baru });
  }),
);

// ---------- Menu ----------
r.get(
  '/menu',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      'SELECT * FROM menus WHERE tenant_id=$1 ORDER BY kategori, nama',
      [req.tenan.id],
    );
    res.json({ menu: rows });
  }),
);

function bacaMenu(b, lama = {}) {
  const kategori = b.kategori ?? lama.kategori ?? 'Makanan';
  if (!['Makanan', 'Minuman', 'Camilan'].includes(kategori))
    throw new HttpError(400, 'Kategori tidak valid');
  return {
    nama: str(b.nama ?? lama.nama, 2, 100, 'Nama menu'),
    deskripsi: strOpsional(b.deskripsi ?? lama.deskripsi ?? '', 300, 'Deskripsi'),
    harga: int(b.harga ?? lama.harga, 100, 10000000, 'Harga'),
    kategori,
    tersedia:
      b.tersedia === undefined
        ? (lama.tersedia ?? true)
        : b.tersedia === 'true' || b.tersedia === true,
  };
}

r.post(
  '/menu',
  upload.single('foto'),
  wrap(async (req, res) => {
    const m = bacaMenu(req.body);
    const {
      rows: [baru],
    } = await pool.query(
      'INSERT INTO menus (tenant_id, nama, deskripsi, harga, kategori, foto, tersedia) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [req.tenan.id, m.nama, m.deskripsi, m.harga, m.kategori, urlFoto(req.file), m.tersedia],
    );
    res.status(201).json({ menu: baru });
  }),
);

async function menuMilik(req) {
  const id = int(req.params.id, 1, 2147483647, 'ID menu');
  const { rows } = await pool.query('SELECT * FROM menus WHERE id=$1 AND tenant_id=$2', [
    id,
    req.tenan.id,
  ]);
  if (!rows[0]) throw new HttpError(404, 'Menu tidak ditemukan');
  return rows[0];
}

r.put(
  '/menu/:id',
  upload.single('foto'),
  wrap(async (req, res) => {
    const lama = await menuMilik(req);
    const m = bacaMenu(req.body, lama);
    const foto = req.file ? urlFoto(req.file) : lama.foto;
    const {
      rows: [baru],
    } = await pool.query(
      'UPDATE menus SET nama=$1, deskripsi=$2, harga=$3, kategori=$4, tersedia=$5, foto=$6 WHERE id=$7 RETURNING *',
      [m.nama, m.deskripsi, m.harga, m.kategori, m.tersedia, foto, lama.id],
    );
    if (req.file) hapusFoto(lama.foto);
    res.json({ menu: baru });
  }),
);

r.delete(
  '/menu/:id',
  wrap(async (req, res) => {
    const lama = await menuMilik(req);
    await pool.query('DELETE FROM menus WHERE id=$1', [lama.id]);
    hapusFoto(lama.foto);
    res.json({ ok: true });
  }),
);

// ---------- Pesanan (eksekusi real-time) ----------
r.get(
  '/pesanan',
  wrap(async (req, res) => {
    const rows = await ambilPesanan(
      "o.tenant_id = $1 AND (o.status IN ('dibuat','diproses','siap') OR (o.status='selesai' AND o.selesai_at::date = current_date))",
      [req.tenan.id],
    );
    res.json({ pesanan: rows });
  }),
);

async function ubahStatus(req, dari, ke, kolom) {
  const id = int(req.params.id, 1, 2147483647, 'ID pesanan');
  const {
    rows: [o],
  } = await pool.query(
    `UPDATE orders SET status=$1, ${kolom}=now() WHERE id=$2 AND tenant_id=$3 AND status=$4 RETURNING id, pembeli_id, status, kode`,
    [ke, id, req.tenan.id, dari],
  );
  if (!o)
    throw new HttpError(
      409,
      'Status pesanan sudah berubah atau pesanan tidak ditemukan. Muat ulang halaman.',
    );
  kirim(o.pembeli_id, 'status', { id: o.id, status: o.status });
  kirim(req.user.id, 'pesanan_update', { id: o.id });
  return o;
}

// SLR-03: input kode antrean pembeli -> pesanan diverifikasi & mulai diproses
r.post(
  '/pesanan/verifikasi',
  wrap(async (req, res) => {
    const kode = str(req.body.kode, 3, 20, 'Kode pesanan');
    const {
      rows: [o],
    } = await pool.query(
      'SELECT id, status FROM orders WHERE tenant_id=$1 AND kode=$2 AND tanggal=current_date',
      [req.tenan.id, kode],
    );
    if (!o) throw new HttpError(404, 'Kode pesanan tidak ditemukan untuk hari ini');
    if (o.status !== 'dibuat')
      throw new HttpError(409, 'Pesanan dengan kode ini sudah diverifikasi sebelumnya');
    req.params.id = o.id;
    await ubahStatus(req, 'dibuat', 'diproses', 'diproses_at');
    const [p] = await ambilPesanan('o.id=$1', [o.id]);
    res.json({ pesanan: p });
  }),
);

// SLR-04 & SLR-05: tombol "Sudah Selesai" -> pembeli otomatis dipindah ke halaman Siap Diambil
r.post(
  '/pesanan/:id/selesai',
  wrap(async (req, res) => {
    await ubahStatus(req, 'diproses', 'siap', 'siap_at');
    res.json({ ok: true });
  }),
);
r.post(
  '/pesanan/:id/diambil',
  wrap(async (req, res) => {
    await ubahStatus(req, 'siap', 'selesai', 'selesai_at');
    res.json({ ok: true });
  }),
);

// ---------- Laporan ----------
r.get(
  '/laporan',
  wrap(async (req, res) => res.json(await laporan(req.query, req.tenan.id))),
);
r.get(
  '/laporan.csv',
  wrap(async (req, res) => {
    const d = await laporan(req.query, req.tenan.id);
    const baris = [
      ['Waktu', 'Kode', 'Pembeli', 'Tipe', 'Penjualan (Rp)', 'Fee penjualan (Rp)', 'Bersih (Rp)'],
    ];
    d.transaksi.forEach((t) =>
      baris.push([
        t.waktu_fmt,
        t.kode,
        t.pembeli,
        t.tipe === 'dine_in' ? 'Dine in' : 'Takeaway',
        t.subtotal,
        t.fee_penjualan,
        t.subtotal - t.fee_penjualan,
      ]),
    );
    baris.push(
      [],
      ['TOTAL', '', '', '', d.ringkasan.penjualan, d.ringkasan.fee_penjualan, d.ringkasan.bersih],
    );
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="laporan-${d.dari}_${d.sampai}.csv"`,
    });
    res.send(csv(baris));
  }),
);

module.exports = r;
