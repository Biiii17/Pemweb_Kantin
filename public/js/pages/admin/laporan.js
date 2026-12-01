/**
 * HALAMAN : Laporan Omzet Tenan
 * Rute    : #/admin/laporan   (peran: admin)
 * API     : GET /api/admin/laporan (+ .csv)
 * Fungsi  : Rekap omzet semua tenan atau per tenan.
 */
import { laporanView } from '../bersama/laporan-view.js';

export const halamanAdminLaporan = (root) => laporanView(root, { dasar: '/admin', admin: true });
