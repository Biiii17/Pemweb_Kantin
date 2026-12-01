/**
 * KERANGKA HALAMAN (topbar + menu samping)
 * Dipakai semua halaman setelah login. Menu samping berbeda untuk tiap peran.
 * Mau menambah/mengubah menu samping? Edit tabel MENU di bawah.
 */
import { S } from './lib/state.js';
import { esc, namaDepan, inisial } from './lib/format.js';
import { keranjang } from './lib/keranjang.js';
import { BERANDA } from './lib/sesi.js';

// [alamat, ikon, label]
const MENU = {
  pembeli: [
    ['/beranda', '🏠', 'Beranda'],
    ['/tenant', '☰', 'Tenant'],
    ['/keranjang', '🛒', 'Keranjang'],
    ['/riwayat', '🧾', 'Pesanan'],
  ],
  penjual: [
    ['/penjual', '📋', 'Pesanan'],
    ['/penjual/menu', '🍽️', 'Menu'],
    ['/penjual/laporan', '📊', 'Laporan'],
    ['/penjual/toko', '🏪', 'Toko'],
  ],
  admin: [
    ['/admin', '📈', 'Ringkasan'],
    ['/admin/tenan', '🏪', 'Tenan'],
    ['/admin/voucher', '🎟️', 'Voucher'],
    ['/admin/ulasan', '💬', 'Ulasan'],
    ['/admin/laporan', '📊', 'Laporan'],
    ['/admin/audit', '🛡️', 'Audit'],
    ['/admin/pengaturan', '⚙️', 'Setelan'],
  ],
};

// Halaman "anak" menyorot menu induknya (mis. Checkout menyorot Keranjang)
function menuAktif(path) {
  if (/^\/(checkout|ringkasan|kode)/.test(path)) return '/keranjang';
  if (/^\/(status|siap)/.test(path)) return '/riwayat';
  if (path.startsWith('/menu/')) return '/tenant';
  return path;
}

/** Pastikan kerangka ada & benar untuk peran saat ini; kembalikan elemen <main>. */
export function pasangShell(path) {
  const app = document.getElementById('app');
  const peran = S.user.role;

  if (app.dataset.shell !== peran) {
    app.dataset.shell = peran;
    const label = peran === 'admin' ? 'Admin' : 'Penjual';
    app.innerHTML = `
      <header class="topbar">
        <a class="brand" href="#${BERANDA[peran]}">
          <img src="/img/logo.png" alt="UNESA">
          <span>UNESA${peran !== 'pembeli' ? ` <small class="muted">· ${label}</small>` : ''}</span>
        </a>
        <span class="spacer"></span>
        <span class="halo">Halo, ${esc(namaDepan())}!</span>
        <a class="avatar" href="#/profil" title="Profil" aria-label="Profil">${esc(inisial())}</a>
      </header>
      <div class="shell">
        <nav class="side">
          ${MENU[peran]
            .map(
              ([href, ikon, teks]) => `
            <a href="#${href}" data-h="${href}">
              <span>${ikon}</span><span>${teks}</span>
              ${href === '/keranjang' ? '<span class="cnt hidden" id="cnt"></span>' : ''}
            </a>`,
            )
            .join('')}
        </nav>
        <main class="main" id="main"></main>
      </div>`;
  }

  const aktif = menuAktif(path);
  const menuAktifHref = MENU[peran]
    .filter(([href]) => aktif === href || aktif.startsWith(`${href}/`))
    .reduce((terpilih, [href]) => (href.length > (terpilih?.length || 0) ? href : terpilih), null);
  app.querySelectorAll('.side a').forEach((a) => {
    const h = a.dataset.h;
    a.classList.toggle('on', h === menuAktifHref);
  });
  segarkanBadge();
  return document.getElementById('main');
}

/** Angka kecil di menu Keranjang. */
function segarkanBadge() {
  const el = document.getElementById('cnt');
  if (!el || S.user?.role !== 'pembeli') return;
  const n = keranjang.jumlah();
  el.textContent = n;
  el.classList.toggle('hidden', !n);
}
window.addEventListener('kansa:keranjang', segarkanBadge);
