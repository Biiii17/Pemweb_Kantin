/**
 * RUTE /api/admin — hanya untuk peran admin
 *   Dashboard, Tenan (CRUD + suspend), Laporan omzet, Voucher (CRUD),
 *   Moderasi ulasan, Pengaturan biaya, Log audit.
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool, catat, pengaturan } = require('../config/db');
const { wajibLogin, peran } = require('../middleware/auth');
const { hapusFoto } = require('../middleware/upload');
const { laporan } = require('../services/laporan');
const {
  HttpError,
  wrap,
  str,
  strOpsional,
  int,
  tanggal,
  cekPassword,
  adaDuplikat,
  csv,
} = require('../utils/helper');

const r = express.Router();
r.use(wajibLogin, peran('admin'));

const USERNAME = /^[a-z0-9._-]{4,30}$/;
function bacaUsername(v) {
  const u = String(v || '')
    .trim()
    .toLowerCase();
  if (!USERNAME.test(u))
    throw new HttpError(400, 'Username 4–30 karakter: huruf, angka, titik, strip, atau underscore');
  return u;
}
function galatDuplikat(e) {
  const c = String(e.constraint);
  if (c.includes('nomor_lapak')) return 'Nomor lapak sudah dipakai tenan lain';
  if (c.includes('username')) return 'Username sudah dipakai';
  return 'Data duplikat';
}

// ---------- Dashboard ----------
r.get(
  '/ringkasan',
  wrap(async (req, res) => {
    const q = async (s) => (await pool.query(s)).rows[0];
    res.json({
      tenan: (await q('SELECT COUNT(*) AS n FROM tenants')).n,
      pembeli: (await q("SELECT COUNT(*) AS n FROM users WHERE role='pembeli'")).n,
      pesanan_hari_ini: (await q('SELECT COUNT(*) AS n FROM orders WHERE tanggal = current_date'))
        .n,
      omzet_hari_ini: (
        await q(
          "SELECT COALESCE(SUM(subtotal),0) AS n FROM orders WHERE tanggal = current_date AND status='selesai'",
        )
      ).n,
      ulasan: (await q("SELECT COUNT(*) AS n FROM reviews WHERE status='tampil'")).n,
      voucher_aktif: (
        await q(
          'SELECT COUNT(*) AS n FROM vouchers WHERE aktif AND current_date BETWEEN berlaku_mulai AND berlaku_sampai',
        )
      ).n,
    });
  }),
);

// ---------- Tenan (CRUD) ----------
r.get(
  '/tenan',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT t.id, t.nomor_lapak, t.nama, t.deskripsi, t.buka, t.created_at, u.id AS user_id, u.nama AS pemilik, u.username, u.status,
       (SELECT COUNT(*) FROM menus m WHERE m.tenant_id=t.id) AS jumlah_menu,
       COALESCE((SELECT SUM(o.subtotal) FROM orders o WHERE o.tenant_id=t.id AND o.status='selesai'),0) AS omzet
     FROM tenants t JOIN users u ON u.id=t.user_id ORDER BY t.nomor_lapak`,
    );
    res.json({ tenan: rows });
  }),
);

r.post(
  '/tenan',
  wrap(async (req, res) => {
    const username = bacaUsername(req.body.username);
    const pemilik = str(req.body.pemilik, 2, 100, 'Nama pemilik');
    const nama = str(req.body.nama, 2, 100, 'Nama tenan');
    const deskripsi = strOpsional(req.body.deskripsi, 200, 'Deskripsi');
    const lapak = int(req.body.nomor_lapak, 1, 999, 'Nomor lapak');
    const hash = await bcrypt.hash(cekPassword(req.body.password), 10);
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const {
        rows: [u],
      } = await db.query(
        "INSERT INTO users (role, nama, username, password_hash) VALUES ('penjual',$1,$2,$3) RETURNING id",
        [pemilik, username, hash],
      );
      const {
        rows: [t],
      } = await db.query(
        'INSERT INTO tenants (user_id, nomor_lapak, nama, deskripsi) VALUES ($1,$2,$3,$4) RETURNING id',
        [u.id, lapak, nama, deskripsi],
      );
      await catat(req.user.id, 'tenan.buat', { tenan_id: t.id, nama, lapak, username }, db);
      await db.query('COMMIT');
      res.status(201).json({ id: t.id });
    } catch (e) {
      await db.query('ROLLBACK').catch(() => {});
      if (adaDuplikat(e)) throw new HttpError(409, galatDuplikat(e));
      throw e;
    } finally {
      db.release();
    }
  }),
);

async function ambilTenan(id) {
  const { rows } = await pool.query(
    'SELECT t.*, u.status, u.nama AS pemilik FROM tenants t JOIN users u ON u.id=t.user_id WHERE t.id=$1',
    [id],
  );
  if (!rows[0]) throw new HttpError(404, 'Tenan tidak ditemukan');
  return rows[0];
}

r.put(
  '/tenan/:id',
  wrap(async (req, res) => {
    const lama = await ambilTenan(int(req.params.id, 1, 2147483647, 'ID tenan'));
    const pemilik = str(req.body.pemilik ?? lama.pemilik, 2, 100, 'Nama pemilik');
    const nama = str(req.body.nama ?? lama.nama, 2, 100, 'Nama tenan');
    const deskripsi = strOpsional(req.body.deskripsi ?? lama.deskripsi, 200, 'Deskripsi');
    const lapak = int(req.body.nomor_lapak ?? lama.nomor_lapak, 1, 999, 'Nomor lapak');
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      await db.query('UPDATE tenants SET nama=$1, deskripsi=$2, nomor_lapak=$3 WHERE id=$4', [
        nama,
        deskripsi,
        lapak,
        lama.id,
      ]);
      await db.query('UPDATE users SET nama=$1 WHERE id=$2', [pemilik, lama.user_id]);
      if (req.body.password)
        await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [
          await bcrypt.hash(cekPassword(req.body.password), 10),
          lama.user_id,
        ]);
      const aksi = lapak !== lama.nomor_lapak ? 'tenan.pindah_lapak' : 'tenan.ubah';
      await catat(
        req.user.id,
        aksi,
        {
          tenan_id: lama.id,
          dari_lapak: lama.nomor_lapak,
          ke_lapak: lapak,
          reset_password: !!req.body.password,
        },
        db,
      );
      await db.query('COMMIT');
      res.json({ ok: true });
    } catch (e) {
      await db.query('ROLLBACK').catch(() => {});
      if (adaDuplikat(e)) throw new HttpError(409, galatDuplikat(e));
      throw e;
    } finally {
      db.release();
    }
  }),
);

r.post(
  '/tenan/:id/suspend',
  wrap(async (req, res) => {
    const t = await ambilTenan(int(req.params.id, 1, 2147483647, 'ID tenan'));
    const status = t.status === 'aktif' ? 'suspend' : 'aktif';
    await pool.query('UPDATE users SET status=$1 WHERE id=$2', [status, t.user_id]);
    await catat(req.user.id, status === 'suspend' ? 'tenan.suspend' : 'tenan.aktifkan', {
      tenan_id: t.id,
      nama: t.nama,
    });
    res.json({ status });
  }),
);

r.delete(
  '/tenan/:id',
  wrap(async (req, res) => {
    const t = await ambilTenan(int(req.params.id, 1, 2147483647, 'ID tenan'));
    const { rows: fotos } = await pool.query('SELECT foto FROM menus WHERE tenant_id=$1', [t.id]);
    await pool.query('DELETE FROM users WHERE id=$1', [t.user_id]); // cascade: tenan & menu
    await catat(req.user.id, 'tenan.hapus', { tenan_id: t.id, nama: t.nama, lapak: t.nomor_lapak });
    fotos.forEach((f) => hapusFoto(f.foto));
    hapusFoto(t.foto);
    res.json({ ok: true });
  }),
);

// ---------- Laporan omzet ----------
r.get(
  '/laporan',
  wrap(async (req, res) => res.json(await laporan(req.query, null))),
);
r.get(
  '/laporan.csv',
  wrap(async (req, res) => {
    const d = await laporan(req.query, null);
    const baris = [
      [
        'Waktu',
        'Tenan',
        'Lapak',
        'Kode',
        'Pembeli',
        'Penjualan (Rp)',
        'Diskon (Rp)',
        'Biaya layanan (Rp)',
        'Fee penjualan (Rp)',
      ],
    ];
    d.transaksi.forEach((t) =>
      baris.push([
        t.waktu_fmt,
        t.tenant_nama,
        t.nomor_lapak,
        t.kode,
        t.pembeli,
        t.subtotal,
        t.diskon,
        t.biaya_layanan,
        t.fee_penjualan,
      ]),
    );
    baris.push(
      [],
      [
        'TOTAL',
        '',
        '',
        '',
        '',
        d.ringkasan.penjualan,
        '',
        d.ringkasan.biaya_layanan,
        d.ringkasan.fee_penjualan,
      ],
    );
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="omzet-${d.dari}_${d.sampai}.csv"`,
    });
    res.send(csv(baris));
  }),
);

// ---------- Voucher (CRUD) ----------
function bacaVoucher(b) {
  const kode = str(b.kode, 3, 40, 'Kode voucher').toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(kode))
    throw new HttpError(400, 'Kode voucher hanya huruf, angka, strip, atau underscore');
  const mulai = tanggal(b.berlaku_mulai, 'Tanggal mulai');
  const sampai = tanggal(b.berlaku_sampai, 'Tanggal berakhir');
  if (sampai < mulai)
    throw new HttpError(400, 'Tanggal berakhir tidak boleh sebelum tanggal mulai');
  return {
    kode,
    mulai,
    sampai,
    nominal: int(b.nominal, 500, 1000000, 'Nominal diskon'),
    min_belanja: int(b.min_belanja ?? 0, 0, 10000000, 'Minimal belanja'),
    aktif: b.aktif === undefined ? true : b.aktif === true || b.aktif === 'true',
  };
}

r.get(
  '/voucher',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT v.*, (SELECT COUNT(*) FROM voucher_claims c WHERE c.voucher_id=v.id) AS klaim,
       (v.aktif AND current_date BETWEEN v.berlaku_mulai AND v.berlaku_sampai) AS berlaku
     FROM vouchers v ORDER BY v.created_at DESC`,
    );
    res.json({ voucher: rows });
  }),
);
r.post(
  '/voucher',
  wrap(async (req, res) => {
    const v = bacaVoucher(req.body);
    try {
      const {
        rows: [n],
      } = await pool.query(
        'INSERT INTO vouchers (kode, nominal, min_belanja, berlaku_mulai, berlaku_sampai, aktif) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
        [v.kode, v.nominal, v.min_belanja, v.mulai, v.sampai, v.aktif],
      );
      await catat(req.user.id, 'voucher.buat', { id: n.id, kode: v.kode, nominal: v.nominal });
      res.status(201).json({ id: n.id });
    } catch (e) {
      if (adaDuplikat(e)) throw new HttpError(409, 'Kode voucher sudah ada');
      throw e;
    }
  }),
);
r.put(
  '/voucher/:id',
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID voucher');
    const v = bacaVoucher(req.body);
    try {
      const { rowCount } = await pool.query(
        'UPDATE vouchers SET kode=$1, nominal=$2, min_belanja=$3, berlaku_mulai=$4, berlaku_sampai=$5, aktif=$6 WHERE id=$7',
        [v.kode, v.nominal, v.min_belanja, v.mulai, v.sampai, v.aktif, id],
      );
      if (!rowCount) throw new HttpError(404, 'Voucher tidak ditemukan');
    } catch (e) {
      if (adaDuplikat(e)) throw new HttpError(409, 'Kode voucher sudah ada');
      throw e;
    }
    await catat(req.user.id, 'voucher.ubah', { id, kode: v.kode, nominal: v.nominal });
    res.json({ ok: true });
  }),
);
r.delete(
  '/voucher/:id',
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID voucher');
    const {
      rows: [v],
    } = await pool.query('DELETE FROM vouchers WHERE id=$1 RETURNING kode', [id]);
    if (!v) throw new HttpError(404, 'Voucher tidak ditemukan');
    await catat(req.user.id, 'voucher.hapus', { id, kode: v.kode });
    res.json({ ok: true });
  }),
);

// ---------- Moderasi ulasan ----------
r.get(
  '/ulasan',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT r.id, r.rating, r.komentar, r.status, r.created_at, u.nama AS pembeli, t.nama AS tenan, t.nomor_lapak
     FROM reviews r JOIN users u ON u.id=r.pembeli_id JOIN tenants t ON t.id=r.tenant_id
     ORDER BY (r.status='tampil') DESC, r.created_at DESC LIMIT 200`,
    );
    res.json({ ulasan: rows });
  }),
);
r.delete(
  '/ulasan/:id',
  wrap(async (req, res) => {
    const id = int(req.params.id, 1, 2147483647, 'ID ulasan');
    const {
      rows: [u],
    } = await pool.query(
      "UPDATE reviews SET status='dihapus' WHERE id=$1 AND status='tampil' RETURNING tenant_id",
      [id],
    );
    if (!u) throw new HttpError(404, 'Ulasan tidak ditemukan');
    await catat(req.user.id, 'ulasan.hapus', { id, tenant_id: u.tenant_id });
    res.json({ ok: true });
  }),
);

// ---------- Pengaturan & audit ----------
r.get(
  '/pengaturan',
  wrap(async (req, res) => res.json(await pengaturan())),
);
r.put(
  '/pengaturan',
  wrap(async (req, res) => {
    const layanan = int(req.body.biaya_layanan_persen, 0, 20, 'Biaya layanan');
    const fee = int(req.body.fee_penjualan_persen, 0, 20, 'Fee penjualan');
    const lokasi = str(req.body.lokasi_pengambilan, 2, 100, 'Lokasi pengambilan');
    const simpan = (k, v) =>
      pool.query(
        'INSERT INTO settings (kunci, nilai) VALUES ($1,$2) ON CONFLICT (kunci) DO UPDATE SET nilai=EXCLUDED.nilai',
        [k, String(v)],
      );
    await simpan('biaya_layanan_persen', layanan);
    await simpan('fee_penjualan_persen', fee);
    await simpan('lokasi_pengambilan', lokasi);
    await catat(req.user.id, 'pengaturan.ubah', { layanan, fee, lokasi });
    res.json({ ok: true });
  }),
);
r.get(
  '/audit',
  wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT a.id, a.aksi, a.detail, a.created_at, u.username FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 200`,
    );
    res.json({ audit: rows });
  }),
);

module.exports = r;
