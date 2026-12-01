/**
 * HALAMAN : Beranda
 * Rute    : #/beranda   (peran: pembeli)
 * API     : GET /api/tenan, GET /api/menu/rekomendasi, GET /api/menu?q=
 * Fungsi  : Sapaan, pencarian menu, daftar tenan, rekomendasi.
 */
import { onLeave } from '../../lib/state.js';
import { esc, namaDepan } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { foto, galat, tampilkan } from '../../lib/ui.js';
import { cari, kartuMenu, pasangTambah } from './_komponen.js';

export async function halamanBeranda(root) {
  const [{ tenan }, { menu }] = await Promise.all([
    api('GET', '/tenan'),
    api('GET', '/menu/rekomendasi'),
  ]);
  const peta = new Map(menu.map((m) => [m.id, m]));
  const el = tampilkan(
    root,
    `<h1>Halo, ${esc(namaDepan())}!</h1><p class="sub">Yuk, pesan makanan favoritmu dari tenant kantin UNESA!</p>
    ${cari()}
    <div id="hasil" class="hidden"></div>
    <div id="utama">
      <h2 style="margin-bottom:1rem">Tenant Kantin</h2>
      <div class="grid3">${
        tenan.length
          ? tenan
              .map(
                (t, i) => `<a class="tenant-card" href="#/tenant/${t.id}">${foto(t.foto, '', i)}
        <div><h3>${esc(t.nama)}</h3><p>${esc(t.deskripsi) || 'Lapak ' + t.nomor_lapak}</p>
        <div class="m">${t.jumlah_menu} menu${t.buka ? '' : ' · <span style="color:var(--red)">Tutup</span>'}${t.rating ? ` · <span class="stars">★</span> ${t.rating}` : ''}</div></div></a>`,
              )
              .join('')
          : '<p class="empty">Belum ada tenan yang aktif.</p>'
      }</div>
      <h2 style="margin-bottom:1.2rem">Rekomendasi Untukmu</h2>
      <div class="menu-grid">${menu.length ? menu.map(kartuMenu).join('') : '<p class="empty">Belum ada menu.</p>'}</div>
    </div>`,
  );
  pasangTambah(el, peta);
  let t,
    no = 0;
  el.querySelector('#q').addEventListener('input', (e) => {
    clearTimeout(t);
    const q = e.target.value.trim();
    t = setTimeout(async () => {
      const mine = ++no;
      if (!q) {
        el.querySelector('#hasil').classList.add('hidden');
        el.querySelector('#utama').classList.remove('hidden');
        return;
      }
      try {
        const { menu: hasil } = await api('GET', '/menu?q=' + encodeURIComponent(q));
        if (mine !== no) return;
        hasil.forEach((m) => peta.set(m.id, m));
        el.querySelector('#utama').classList.add('hidden');
        const h = el.querySelector('#hasil');
        h.classList.remove('hidden');
        h.innerHTML = `<h2 style="margin-bottom:1rem">Hasil pencarian</h2><div class="menu-grid">${hasil.length ? hasil.map(kartuMenu).join('') : ''}</div>${hasil.length ? '' : '<p class="empty">Menu tidak ditemukan.</p>'}`;
      } catch (e) {
        galat(e);
      }
    }, 250);
  });
  onLeave(() => clearTimeout(t));
}
