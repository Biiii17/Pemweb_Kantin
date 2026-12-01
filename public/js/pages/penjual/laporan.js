/**
 * HALAMAN : Laporan Penjualan
 * Rute    : #/penjual/laporan   (peran: penjual)
 * API     : GET /api/penjual/laporan (+ .csv)
 * Fungsi  : Rekap omzet harian/bulanan milik tenan sendiri.
 */
import { laporanView } from '../bersama/laporan-view.js';

export const halamanLaporanPenjual = (root) =>
  laporanView(root, { dasar: '/penjual', admin: false });
