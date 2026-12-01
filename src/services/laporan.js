/**
 * LAPORAN OMZET
 * laporan() menghitung rekap harian/bulanan + riwayat transaksi
 * (hanya pesanan berstatus Selesai). tenantId = null berarti semua tenan (admin).
 */
const { pool } = require('../config/db');
const { tanggal, int } = require('../utils/helper');

const wib = (d) =>
  new Date(d)
    .toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })
    .replace(/(\d{2})\.(\d{2})$/, '$1:$2');

// Rekap omzet (hanya pesanan berstatus Selesai). tenantId=null -> semua tenan (admin).
async function laporan(q, tenantId) {
  const hariIni = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
  const dari = q.dari ? tanggal(q.dari, 'Tanggal awal') : hariIni.slice(0, 8) + '01';
  const sampai = q.sampai ? tanggal(q.sampai, 'Tanggal akhir') : hariIni;
  const mode = q.mode === 'bulanan' ? 'bulanan' : 'harian';
  const fmt = mode === 'bulanan' ? 'YYYY-MM' : 'YYYY-MM-DD';
  let tid = tenantId;
  if (tid == null && q.tenant_id) tid = int(q.tenant_id, 1, 2147483647, 'Tenan');

  const p = [dari, sampai];
  let kondisi = "o.status='selesai' AND o.created_at::date BETWEEN $1 AND $2";
  if (tid != null) {
    p.push(tid);
    kondisi += ' AND o.tenant_id = $3';
  }

  const { rows: transaksi } = await pool.query(
    `SELECT o.id, o.kode, o.created_at, o.tipe, o.tenant_nama, o.nomor_lapak, o.subtotal, o.diskon, o.biaya_layanan, o.fee_penjualan, o.total, u.nama AS pembeli
     FROM orders o JOIN users u ON u.id = o.pembeli_id WHERE ${kondisi} ORDER BY o.created_at DESC LIMIT 5000`,
    p,
  );
  const { rows: rekap } = await pool.query(
    `SELECT to_char(o.created_at, '${fmt}') AS periode, COUNT(*) AS jumlah, SUM(o.subtotal) AS penjualan,
       SUM(o.fee_penjualan) AS fee_penjualan, SUM(o.biaya_layanan) AS biaya_layanan
     FROM orders o WHERE ${kondisi} GROUP BY 1 ORDER BY 1 DESC`,
    p,
  );
  const jum = (k) => transaksi.reduce((a, t) => a + t[k], 0);
  return {
    dari,
    sampai,
    mode,
    ringkasan: {
      jumlah: transaksi.length,
      penjualan: jum('subtotal'),
      fee_penjualan: jum('fee_penjualan'),
      biaya_layanan: jum('biaya_layanan'),
      bersih: jum('subtotal') - jum('fee_penjualan'),
    },
    rekap: rekap.map((x) => ({ ...x, bersih: x.penjualan - x.fee_penjualan })),
    transaksi: transaksi.map((t) => ({ ...t, waktu_fmt: wib(t.created_at) })),
  };
}

module.exports = { laporan };
