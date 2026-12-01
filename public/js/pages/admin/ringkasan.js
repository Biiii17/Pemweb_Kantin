/**
 * HALAMAN : Dashboard Admin
 * Rute    : #/admin   (peran: admin)
 * API     : GET /api/admin/ringkasan
 * Fungsi  : Angka ringkas platform hari ini.
 */
import { rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan } from '../../lib/ui.js';

export async function halamanAdminRingkasan(root) {
  const d = await api('GET', '/admin/ringkasan');
  tampilkan(
    root,
    `<h1>Dashboard Admin</h1><p class="sub">Ringkasan platform KANSA hari ini</p>
    <div class="stats">${[
      ['Tenan', d.tenan],
      ['Pembeli terdaftar', d.pembeli],
      ['Pesanan hari ini', d.pesanan_hari_ini],
      ['Omzet hari ini', rupiah(d.omzet_hari_ini)],
      ['Ulasan tampil', d.ulasan],
      ['Voucher berlaku', d.voucher_aktif],
    ]
      .map(([l, n]) => `<div class="stat"><small>${l}</small><b>${n}</b></div>`)
      .join('')}</div>
    <div class="card"><h3>Mulai dari sini</h3><p class="muted" style="margin-top:.4rem">Tambahkan tenan di menu <a href="#/admin/tenan">Tenan</a>, lalu berikan username &amp; password-nya kepada pemilik lapak.
    Database PostgreSQL dapat dibuka langsung lewat Navicat dengan kredensial yang sama dengan file <code>.env</code>.</p></div>`,
  );
}
