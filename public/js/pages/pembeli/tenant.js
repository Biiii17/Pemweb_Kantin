/**
 * HALAMAN : Tenant
 * Rute    : #/tenant  dan  #/tenant/:id   (peran: pembeli)
 * API     : GET /api/tenan, GET /api/tenan/:id
 * Fungsi  : Menu per tenan (tab Tenant 1/2/3) + rating & ulasan.
 */
import { bintang, esc, tgl } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan } from '../../lib/ui.js';
import { cari, kartuMenu, pasangTambah } from './_komponen.js';

export async function halamanTenant(root, { id }) {
  const { tenan: daftar } = await api('GET', '/tenan');
  if (!daftar.length) {
    tampilkan(root, `${cari()}<p class="empty">Belum ada tenan yang aktif.</p>`);
    return;
  }
  const tid = Number(id) || daftar[0].id;
  const d = await api('GET', '/tenan/' + tid);
  const menu = d.menu.map((m) => ({
    ...m,
    tenant_id: d.tenan.id,
    tenan_nama: d.tenan.nama,
    buka: d.tenan.buka,
  }));
  const peta = new Map(menu.map((m) => [m.id, m]));
  const el = tampilkan(
    root,
    `${cari()}
    <div class="pills">${daftar.map((t) => `<a class="pill ${t.id === tid ? 'on' : ''}" href="#/tenant/${t.id}">${esc(t.nama)}</a>`).join('')}</div>
    ${d.tenan.buka ? '' : '<div class="err">Tenan ini sedang tutup. Kamu belum bisa memesan.</div>'}
    <div class="menu-grid" id="grid"></div>
    <h2 style="margin:2.4rem 0 .4rem">Ulasan ${esc(d.tenan.nama)}</h2>
    <p class="muted">${d.rating.jumlah ? `<span class="stars">${bintang(d.rating.rata)}</span> ${d.rating.rata} dari ${d.rating.jumlah} ulasan` : 'Belum ada ulasan.'}</p>
    <div>${d.ulasan.map((u) => `<div class="ulasan"><b>${esc(u.nama)}</b> <span class="stars">${bintang(u.rating)}</span> <small class="muted">${tgl(u.created_at)}</small>${u.komentar ? `<p>${esc(u.komentar)}</p>` : ''}</div>`).join('')}</div>`,
  );
  const grid = el.querySelector('#grid');
  const tampil = (q = '') => {
    const f = menu.filter((m) => m.nama.toLowerCase().includes(q.toLowerCase()));
    grid.innerHTML = f.length
      ? f.map(kartuMenu).join('')
      : '<p class="empty">Menu tidak ditemukan.</p>';
  };
  tampil();
  el.querySelector('#q').addEventListener('input', (e) => tampil(e.target.value.trim()));
  pasangTambah(el, peta);
}
