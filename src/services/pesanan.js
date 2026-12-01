/**
 * QUERY PESANAN
 * ambilPesanan() mengambil pesanan lengkap dengan item & rating.
 * Dipakai bersama oleh rute pembeli dan penjual.
 */
const { pool } = require('../config/db');

// Ambil pesanan beserta item & rating. `where` hanya berisi SQL tetap dari kode (bukan input pengguna).
async function ambilPesanan(where, params, db = pool) {
  const { rows } = await db.query(
    `SELECT o.*, u.nama AS pembeli_nama, u.nim AS pembeli_nim,
       COALESCE(json_agg(json_build_object('nama', i.nama_menu, 'foto', i.foto, 'harga', i.harga,
         'jumlah', i.jumlah, 'catatan', i.catatan) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS items,
       (SELECT r.rating FROM reviews r WHERE r.order_id = o.id) AS rating
     FROM orders o
     JOIN users u ON u.id = o.pembeli_id
     LEFT JOIN order_items i ON i.order_id = o.id
     WHERE ${where}
     GROUP BY o.id, u.nama, u.nim
     ORDER BY o.created_at DESC`,
    params,
  );
  return rows;
}

module.exports = { ambilPesanan };
