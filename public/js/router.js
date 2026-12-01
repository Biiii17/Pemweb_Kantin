/**
 * ROUTER (pengatur halaman)
 * Alamat memakai tanda #, mis. #/beranda atau #/menu/5.
 * Mau menambah halaman baru?
 *   1. buat file di pages/<peran>/nama.js yang meng-export fungsi halaman
 *   2. impor di sini, lalu tambahkan satu baris di tabel RUTE.
 * Kolom: [alamat, siapa yang boleh, fungsi halaman]
 *   'publik' = tanpa login | 'semua' = semua peran | 'pembeli' | 'penjual' | 'admin'
 */
import { S } from './lib/state.js';
import { esc } from './lib/format.js';
import { BERANDA, pindah } from './lib/sesi.js';
import { pasangShell } from './shell.js';

// ---- halaman publik
import { halamanLanding } from './pages/publik/landing.js';
import { halamanLogin } from './pages/publik/login.js';
import { halamanDaftar } from './pages/publik/daftar.js';
// ---- halaman pembeli
import { halamanBeranda } from './pages/pembeli/beranda.js';
import { halamanTenant } from './pages/pembeli/tenant.js';
import { halamanMenuDetail } from './pages/pembeli/menu-detail.js';
import { halamanKeranjang } from './pages/pembeli/keranjang.js';
import { halamanCheckout } from './pages/pembeli/checkout.js';
import { halamanRingkasan } from './pages/pembeli/ringkasan.js';
import { halamanKodePesanan } from './pages/pembeli/kode-pesanan.js';
import { halamanStatusPesanan } from './pages/pembeli/status-pesanan.js';
import { halamanSiapDiambil } from './pages/pembeli/siap-diambil.js';
import { halamanRiwayat } from './pages/pembeli/riwayat.js';
// ---- halaman penjual
import { halamanPesananPenjual } from './pages/penjual/pesanan.js';
import { halamanMenuPenjual } from './pages/penjual/menu.js';
import { halamanLaporanPenjual } from './pages/penjual/laporan.js';
import { halamanTokoPenjual } from './pages/penjual/toko.js';
// ---- halaman admin
import { halamanAdminRingkasan } from './pages/admin/ringkasan.js';
import { halamanAdminTenan } from './pages/admin/tenan.js';
import { halamanAdminVoucher } from './pages/admin/voucher.js';
import { halamanAdminUlasan } from './pages/admin/ulasan.js';
import { halamanAdminLaporan } from './pages/admin/laporan.js';
import { halamanAdminAudit } from './pages/admin/audit.js';
import { halamanAdminPengaturan } from './pages/admin/pengaturan.js';
// ---- halaman bersama
import { halamanProfil } from './pages/bersama/profil.js';

const RUTE = [
  // publik
  ['/', 'publik', halamanLanding],
  ['/login', 'publik', halamanLogin],
  ['/daftar', 'publik', halamanDaftar],
  // pembeli
  ['/beranda', 'pembeli', halamanBeranda],
  ['/tenant', 'pembeli', halamanTenant],
  ['/tenant/:id', 'pembeli', halamanTenant],
  ['/menu/:id', 'pembeli', halamanMenuDetail],
  ['/keranjang', 'pembeli', halamanKeranjang],
  ['/checkout', 'pembeli', halamanCheckout],
  ['/ringkasan', 'pembeli', halamanRingkasan],
  ['/kode/:ids', 'pembeli', halamanKodePesanan],
  ['/status/:id', 'pembeli', halamanStatusPesanan],
  ['/siap/:id', 'pembeli', halamanSiapDiambil],
  ['/riwayat', 'pembeli', halamanRiwayat],
  // penjual
  ['/penjual', 'penjual', halamanPesananPenjual],
  ['/penjual/menu', 'penjual', halamanMenuPenjual],
  ['/penjual/laporan', 'penjual', halamanLaporanPenjual],
  ['/penjual/toko', 'penjual', halamanTokoPenjual],
  // admin
  ['/admin', 'admin', halamanAdminRingkasan],
  ['/admin/tenan', 'admin', halamanAdminTenan],
  ['/admin/voucher', 'admin', halamanAdminVoucher],
  ['/admin/ulasan', 'admin', halamanAdminUlasan],
  ['/admin/laporan', 'admin', halamanAdminLaporan],
  ['/admin/audit', 'admin', halamanAdminAudit],
  ['/admin/pengaturan', 'admin', halamanAdminPengaturan],
  // semua peran
  ['/profil', 'semua', halamanProfil],
];

/** Cari rute yang cocok dengan alamat, mis. '/menu/5' -> { peran, halaman, params: {id:'5'} } */
function cocokkan(path) {
  const bagian = path.split('/');
  for (const [pola, peran, halaman] of RUTE) {
    const p = pola.split('/');
    if (p.length !== bagian.length) continue;
    const params = {};
    const cocok = p.every((seg, i) => {
      if (!seg.startsWith(':')) return seg === bagian[i];
      params[seg.slice(1)] = decodeURIComponent(bagian[i]);
      return bagian[i] !== '';
    });
    if (cocok) return { peran, halaman, params };
  }
  return null;
}

/** Dipanggil setiap alamat (#...) berubah. */
export async function render() {
  const app = document.getElementById('app');

  // bersihkan halaman sebelumnya (listener, timer, pop-up)
  S.keluar.forEach((fn) => {
    try {
      fn();
    } catch {
      /* abaikan */
    }
  });
  S.keluar = [];
  document.querySelectorAll('.overlay').forEach((o) => o.remove());

  const path = (location.hash.slice(1) || '/').split('?')[0];
  const rute = cocokkan(path);
  if (!rute) return pindah(S.user ? BERANDA[S.user.role] : '/');
  window.scrollTo(0, 0);

  // halaman publik (tanpa kerangka)
  if (rute.peran === 'publik') {
    if (S.user && path !== '/') return pindah(BERANDA[S.user.role]); // sudah login: tak perlu ke login/daftar
    app.dataset.shell = '';
    return rute.halaman(app, rute.params);
  }

  // halaman yang butuh login & peran yang sesuai
  if (!S.user) return pindah('/login');
  if (rute.peran !== 'semua' && rute.peran !== S.user.role) return pindah(BERANDA[S.user.role]);

  const main = pasangShell(path);
  main.innerHTML = '<p class="empty">Memuat…</p>';
  try {
    await rute.halaman(main, rute.params);
  } catch (e) {
    main.innerHTML = `<div class="err">${esc(e.message)}</div>`;
  }
}
