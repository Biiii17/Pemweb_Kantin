/**
 * RUTE PEMBELI (dipasang di /api)
 *   Katalog   : GET /tenan, /tenan/:id, /menu, /menu/rekomendasi, /menu/:id
 *   Voucher   : POST /voucher/cek
 *   Checkout  : POST /pesanan  (satu pesanan per tenan, kode pesanan dibuat di sini)
 *   Riwayat   : GET /pesanan, /pesanan/:id, /pesanan-banyak
 *   Ulasan    : POST /pesanan/:id/ulasan
 */
const express = require('express');
const { pool, pengaturan } = require('../config/db');
const { wajibLogin, peran } = require('../middleware/auth');
const { kirim } = require('../services/realtime');
const { ambilPesanan } = require('../services/pesanan');
const { HttpError, wrap, int, strOpsional } = require('../utils/helper');

const r = express.Router();
r.use(wajibLogin);

// ---------- Info umum ----------
r.get(
  '/pengaturan',
  wrap(async (req, res) => res.json(await pengaturan())),
);

// ---------- Katalog ----------
r.get(
  '/tenan',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT t.id, t.nomor_lapak, t.nama, t.deskripsi, t.foto, t.buka,
        (SELECT COUNT(*) FROM menus m WHERE m.tenant_id = t.id AND m.tersedia) AS jumlah_menu,
        (SELECT ROUND(AVG(rt.rating)::numeric, 1)::float FROM reviews rt WHERE rt.tenant_id = t.id AND rt.status='tampil') AS rating,
        (SELECT COUNT(*) FROM reviews rt WHERE rt.tenant_id = t.id AND rt.status='tampil') AS jumlah_ulasan
     FROM tenants t JOIN users u ON u.id = t.user_id
     WHERE u.status = 'aktif' ORDER BY t.nomor_lapak`,
    );
    res.json({ tenan: rows });
  }),
);

r.get(
  '/tenan/:id',
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID tenan');
    const { rows } = await pool.query(
      `SELECT t.id, t.nomor_lapak, t.nama, t.deskripsi, t.foto, t.buka
     FROM tenants t JOIN users u ON u.id = t.user_id WHERE t.id=$1 AND u.status='aktif'`,
      [id],
    );
    if (!rows[0]) throw new HttpError(404, 'Tenan tidak ditemukan');
    const menu = await pool.query(
      'SELECT id, nama, deskripsi, harga, kategori, foto, tersedia FROM menus WHERE tenant_id=$1 ORDER BY tersedia DESC, nama',
      [id],
    );
    const ulasan = await pool.query(
      `SELECT r.id, r.rating, r.komentar, r.created_at, u.nama
     FROM reviews r JOIN users u ON u.id = r.pembeli_id
     WHERE r.tenant_id=$1 AND r.status='tampil' ORDER BY r.created_at DESC LIMIT 30`,
      [id],
    );
    const ringkas = await pool.query(
      `SELECT ROUND(AVG(rating)::numeric,1)::float AS rata, COUNT(*) AS jumlah FROM reviews WHERE tenant_id=$1 AND status='tampil'`,
      [id],
    );
    res.json({ tenan: rows[0], menu: menu.rows, ulasan: ulasan.rows, rating: ringkas.rows[0] });
  }),
);

const MENU_SQL = `SELECT m.id, m.nama, m.deskripsi, m.harga, m.kategori, m.foto, m.tersedia,
    t.id AS tenant_id, t.nama AS tenan_nama, t.nomor_lapak, t.buka
  FROM menus m JOIN tenants t ON t.id = m.tenant_id JOIN users u ON u.id = t.user_id`;

r.get(
  '/menu',
  wrap(async (req, res) => {
    const q = strOpsional(req.query.q, 60, 'Kata kunci');
    const { rows } = await pool.query(
      `${MENU_SQL} WHERE u.status='aktif' AND (m.nama ILIKE $1 OR t.nama ILIKE $1 OR m.kategori ILIKE $1)
     ORDER BY m.tersedia DESC, m.nama LIMIT 60`,
      ['%' + q.replace(/[%_\\]/g, '\\$&') + '%'],
    );
    res.json({ menu: rows });
  }),
);

r.get(
  '/menu/rekomendasi',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      `${MENU_SQL} LEFT JOIN (SELECT menu_id, SUM(jumlah) AS n FROM order_items GROUP BY menu_id) s ON s.menu_id = m.id
     WHERE u.status='aktif' AND m.tersedia ORDER BY COALESCE(s.n,0) DESC, m.id DESC LIMIT 5`,
    );
    res.json({ menu: rows });
  }),
);

r.get(
  '/menu/:id',
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID menu');
    const { rows } = await pool.query(`${MENU_SQL} WHERE m.id=$1 AND u.status='aktif'`, [id]);
    if (!rows[0]) throw new HttpError(404, 'Menu tidak ditemukan');
    res.json({ menu: rows[0] });
  }),
);

// ---------- Voucher ----------
async function cariVoucher(db, kode, userId, subtotal) {
  const { rows } = await db.query(
    `SELECT * FROM vouchers WHERE upper(kode)=upper($1) AND aktif AND current_date BETWEEN berlaku_mulai AND berlaku_sampai`,
    [kode],
  );
  const v = rows[0];
  if (!v) throw new HttpError(400, 'Kode voucher tidak valid atau sudah kedaluwarsa');
  if (subtotal < v.min_belanja)
    throw new HttpError(
      400,
      `Minimal belanja untuk voucher ini Rp${v.min_belanja.toLocaleString('id-ID')}`,
    );
  const pakai = await db.query('SELECT 1 FROM voucher_claims WHERE voucher_id=$1 AND user_id=$2', [
    v.id,
    userId,
  ]);
  if (pakai.rowCount) throw new HttpError(400, 'Voucher ini sudah pernah kamu gunakan');
  return v;
}

r.post(
  '/voucher/cek',
  peran('pembeli'),
  wrap(async (req, res) => {
    const subtotal = int(req.body.subtotal, 0, 100000000, 'Subtotal');
    const v = await cariVoucher(pool, String(req.body.kode || '').trim(), req.user.id, subtotal);
    res.json({ kode: v.kode, nominal: Math.min(v.nominal, subtotal) });
  }),
);

// ---------- Checkout ----------
r.post(
  '/pesanan',
  peran('pembeli'),
  wrap(async (req, res) => {
    const { tipe, items } = req.body;
    if (!['dine_in', 'takeaway'].includes(tipe))
      throw new HttpError(400, 'Tipe pesanan tidak valid');
    if (!Array.isArray(items) || !items.length || items.length > 50)
      throw new HttpError(400, 'Keranjang kosong');

    const baris = new Map(); // menu_id -> {jumlah, catatan}
    for (const it of items) {
      const menuId = int(it.menu_id, 1, 2147483647, 'Menu');
      const jumlah = int(it.jumlah, 1, 50, 'Jumlah');
      const catatan = strOpsional(it.catatan, 100, 'Catatan');
      if (baris.has(menuId)) throw new HttpError(400, 'Menu duplikat di keranjang');
      baris.set(menuId, { jumlah, catatan });
    }

    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const cfg = await pengaturan(db);
      const { rows: menu } = await db.query(
        `SELECT m.*, t.id AS tid, t.nama AS tnama, t.nomor_lapak, t.buka, t.user_id AS tuser, u.status AS ustatus
       FROM menus m JOIN tenants t ON t.id = m.tenant_id JOIN users u ON u.id = t.user_id WHERE m.id = ANY($1)`,
        [[...baris.keys()]],
      );
      if (menu.length !== baris.size)
        throw new HttpError(400, 'Ada menu yang sudah tidak tersedia');

      const grup = new Map();
      for (const m of menu) {
        if (!m.tersedia) throw new HttpError(400, `Menu "${m.nama}" sedang habis`);
        if (!m.buka || m.ustatus !== 'aktif')
          throw new HttpError(400, `Tenan ${m.tnama} sedang tutup`);
        const { jumlah, catatan } = baris.get(m.id);
        if (!grup.has(m.tid))
          grup.set(m.tid, {
            tid: m.tid,
            tnama: m.tnama,
            lapak: m.nomor_lapak,
            tuser: m.tuser,
            items: [],
            subtotal: 0,
          });
        const g = grup.get(m.tid);
        g.items.push({ m, jumlah, catatan });
        g.subtotal += m.harga * jumlah;
      }
      const daftar = [...grup.values()];
      const totalSub = daftar.reduce((a, g) => a + g.subtotal, 0);

      // Voucher (diskon dibagi proporsional ke tiap pesanan tenan)
      let voucher = null,
        diskonTotal = 0;
      const kodeV = String(req.body.voucher || '').trim();
      if (kodeV) {
        voucher = await cariVoucher(db, kodeV, req.user.id, totalSub);
        diskonTotal = Math.min(voucher.nominal, totalSub);
      }
      let sisa = diskonTotal;
      daftar.forEach((g, i) => {
        g.diskon =
          i === daftar.length - 1 ? sisa : Math.floor((diskonTotal * g.subtotal) / totalSub);
        g.diskon = Math.min(g.diskon, g.subtotal);
        sisa -= g.diskon;
      });

      const nim3 = (req.user.nim || '000').slice(-3).padStart(3, '0');
      const hasil = [];
      for (const g of daftar) {
        await db.query('SELECT pg_advisory_xact_lock($1)', [g.tid]);
        const {
          rows: [{ urutan }],
        } = await db.query(
          'SELECT COALESCE(MAX(urutan),0)+1 AS urutan FROM orders WHERE tenant_id=$1 AND tanggal=current_date',
          [g.tid],
        );
        const kode = `${g.lapak}${nim3}${String(urutan).padStart(2, '0')}`;
        const biaya = Math.round((g.subtotal * cfg.biaya_layanan_persen) / 100);
        const fee = Math.round((g.subtotal * cfg.fee_penjualan_persen) / 100);
        const total = g.subtotal - g.diskon + biaya;
        const {
          rows: [o],
        } = await db.query(
          `INSERT INTO orders (kode, urutan, pembeli_id, tenant_id, tenant_nama, nomor_lapak, tipe, lokasi,
           subtotal, diskon, biaya_layanan, fee_penjualan, total, voucher_kode)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id, kode`,
          [
            kode,
            urutan,
            req.user.id,
            g.tid,
            g.tnama,
            g.lapak,
            tipe,
            cfg.lokasi_pengambilan,
            g.subtotal,
            g.diskon,
            biaya,
            fee,
            total,
            voucher ? voucher.kode : null,
          ],
        );
        for (const { m, jumlah, catatan } of g.items)
          await db.query(
            `INSERT INTO order_items (order_id, menu_id, nama_menu, foto, harga, jumlah, catatan) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [o.id, m.id, m.nama, m.foto, m.harga, jumlah, catatan],
          );
        hasil.push({ id: o.id, tuser: g.tuser });
      }
      if (voucher)
        await db.query(
          'INSERT INTO voucher_claims (voucher_id, user_id, order_id) VALUES ($1,$2,$3)',
          [voucher.id, req.user.id, hasil[0].id],
        );
      await db.query('COMMIT');
      hasil.forEach((h) => kirim(h.tuser, 'pesanan_baru', { id: h.id }));
      res.status(201).json({ ids: hasil.map((h) => h.id) });
    } catch (e) {
      await db.query('ROLLBACK').catch(() => {});
      if (e.code === '23505')
        throw new HttpError(409, 'Terjadi benturan kode pesanan, silakan coba lagi');
      throw e;
    } finally {
      db.release();
    }
  }),
);

// ---------- Pesanan & riwayat ----------
r.get(
  '/pesanan',
  peran('pembeli'),
  wrap(async (req, res) => {
    const f = req.query.status;
    let where = 'o.pembeli_id = $1';
    if (f === 'diproses') where += " AND o.status <> 'selesai'";
    else if (f === 'selesai') where += " AND o.status = 'selesai'";
    res.json({ pesanan: await ambilPesanan(where, [req.user.id]) });
  }),
);

r.get(
  '/pesanan/:id',
  peran('pembeli'),
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID pesanan');
    const [p] = await ambilPesanan('o.id = $1 AND o.pembeli_id = $2', [id, req.user.id]);
    if (!p) throw new HttpError(404, 'Pesanan tidak ditemukan');
    res.json({ pesanan: p });
  }),
);

r.get(
  '/pesanan-banyak',
  peran('pembeli'),
  wrap(async (req, res) => {
    const ids = String(req.query.ids || '')
      .split(',')
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 20);
    res.json({
      pesanan: ids.length
        ? await ambilPesanan('o.id = ANY($1) AND o.pembeli_id = $2', [ids, req.user.id])
        : [],
    });
  }),
);

r.post(
  '/pesanan/:id/ulasan',
  peran('pembeli'),
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID pesanan');
    const rating = int(req.body.rating, 1, 5, 'Rating');
    const komentar = strOpsional(req.body.komentar, 300, 'Komentar');
    const {
      rows: [o],
    } = await pool.query('SELECT id, tenant_id, status FROM orders WHERE id=$1 AND pembeli_id=$2', [
      id,
      req.user.id,
    ]);
    if (!o) throw new HttpError(404, 'Pesanan tidak ditemukan');
    if (o.status !== 'selesai')
      throw new HttpError(400, 'Ulasan hanya bisa diberikan setelah pesanan selesai');
    if (!o.tenant_id) throw new HttpError(400, 'Tenan sudah tidak aktif');
    try {
      await pool.query(
        'INSERT INTO reviews (order_id, pembeli_id, tenant_id, rating, komentar) VALUES ($1,$2,$3,$4,$5)',
        [o.id, req.user.id, o.tenant_id, rating, komentar],
      );
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'Pesanan ini sudah kamu ulas');
      throw e;
    }
    res.status(201).json({ ok: true });
  }),
);

module.exports = r;
