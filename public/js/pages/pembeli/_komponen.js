/**
 * KOMPONEN BERSAMA HALAMAN PEMBELI
 *   kartuMenu()      : kartu menu (foto, nama, harga, tombol +)
 *   pasangTambah()   : membuat tombol + menambah ke keranjang
 *   cari()           : kotak pencarian
 *   detailPesanan()  : pop-up rincian pesanan
 */
import { esc, rupiah } from '../../lib/format.js';
import { foto, modal, toast } from '../../lib/ui.js';
import { keranjang } from '../../lib/keranjang.js';

export const ikon = (m, i) => foto(m.foto, m.nama, i);

export function kartuMenu(m, i) {
  const off = !m.tersedia || !m.buka;
  return `<div class="menu-card"><a href="#/menu/${m.id}">${ikon(m, i)}</a>
    <a href="#/menu/${m.id}" class="nm">${esc(m.nama)}</a>
    ${!m.tersedia ? '<span class="tag">Habis</span>' : !m.buka ? '<span class="tag">Tenan tutup</span>' : ''}
    <div class="pr"><span>${rupiah(m.harga)}</span><button class="plus-btn" data-add="${m.id}" ${off ? 'disabled' : ''} aria-label="Tambah ${esc(m.nama)} ke keranjang">+</button></div></div>`;
}
export function pasangTambah(el, peta) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const m = peta.get(Number(b.dataset.add));
    if (m) {
      keranjang.tambah(m);
      toast(`${m.nama} ditambahkan ke keranjang`);
    }
  });
}
export const cari = (placeholder = 'Cari Menu....') =>
  `<div class="search"><span>🔍</span><input id="q" placeholder="${placeholder}" autocomplete="off" maxlength="60" aria-label="Cari menu"></div>`;

export function detailPesanan(p) {
  const m =
    modal(`<h2>Detail Pesanan ${esc(p.kode)}</h2><p class="muted">${esc(p.tenant_nama)} · ${p.tipe === 'dine_in' ? 'Dine in' : 'Takeaway'} · ${esc(p.lokasi)}</p>
    ${p.items.map((i) => `<div class="row" style="justify-content:space-between;padding:.5rem 0"><div><b>${esc(i.nama)}</b> ×${i.jumlah}${i.catatan ? `<div class="muted" style="font-size:.8rem">Catatan: ${esc(i.catatan)}</div>` : ''}</div><span>${rupiah(i.harga * i.jumlah)}</span></div>`).join('')}
    <hr style="border:0;border-top:1px solid var(--line);margin:.8rem 0">
    <div class="row" style="justify-content:space-between"><span class="muted">Subtotal</span><span>${rupiah(p.subtotal)}</span></div>
    ${p.diskon ? `<div class="row" style="justify-content:space-between"><span class="muted">Diskon</span><span>−${rupiah(p.diskon)}</span></div>` : ''}
    <div class="row" style="justify-content:space-between"><span class="muted">Biaya layanan</span><span>${rupiah(p.biaya_layanan)}</span></div>
    <div class="row" style="justify-content:space-between;margin-top:.4rem"><b>Total</b><b class="big-price" style="font-size:1.2rem">${rupiah(p.total)}</b></div>
    <div class="actions"><button class="btn" data-tutup>Tutup</button></div>`);
  return m;
}
