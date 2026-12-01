/**
 * HALAMAN : Keranjang Pesanan
 * Rute    : #/keranjang   (peran: pembeli)
 * API     : — (data di localStorage, lihat lib/keranjang.js)
 * Fungsi  : Ubah jumlah, hapus, ringkasan harga, menuju checkout.
 */
import { S } from '../../lib/state.js';
import { esc, rupiah } from '../../lib/format.js';
import { foto, tampilkan } from '../../lib/ui.js';
import { hitung, keranjang } from '../../lib/keranjang.js';

export async function halamanKeranjang(root) {
  const el = tampilkan(root, '');
  const gambar = (i, n) => foto(i.foto, i.nama, n);
  function gambarUlang() {
    const items = keranjang.ambil();
    const h = hitung(items);
    const n = items.reduce((a, i) => a + i.jumlah, 0);
    el.innerHTML = `<h1>Keranjang Pesanan</h1><p class="sub">Yuk, cek lagi pesananmu sebelum checkout</p>
      ${
        items.length
          ? `<div class="cart-layout"><div>${items
              .map(
                (i, k) => `<div class="cart-item">${gambar(i, k)}
        <div class="body"><h3>${esc(i.nama)}</h3><div style="color:var(--blue);font-weight:700;margin:.15rem 0">${rupiah(i.harga)}</div>
          <div class="muted" style="font-size:.8rem;margin-bottom:.4rem">${esc(i.tenan_nama)}</div>
          <input class="input" data-cat="${i.menu_id}" value="${esc(i.catatan)}" placeholder="Catatan (opsional)" maxlength="100" style="padding:.4rem .7rem;font-size:.85rem;margin-bottom:.6rem" aria-label="Catatan">
          <div class="stepper"><button data-min="${i.menu_id}" aria-label="Kurangi">–</button><span>${i.jumlah}</span><button class="plus" data-plus="${i.menu_id}" aria-label="Tambah">+</button></div></div>
        <button class="hapus" data-del="${i.menu_id}">Hapus</button></div>`,
              )
              .join('')}</div>
        <aside class="sum"><h3 style="margin-bottom:.8rem">Ringkasan</h3>
          ${items.map((i) => `<div class="ln"><span>${esc(i.nama)} (${i.jumlah}x)</span><span>${rupiah(i.harga * i.jumlah)}</span></div>`).join('')}
          <div class="ln" style="margin-top:.4rem"><span>Biaya layanan (${S.pengaturan.biaya_layanan_persen}%)</span><span>${rupiah(h.biaya)}</span></div>
          <div class="tot"><span>Total (${n} item)</span><b>${rupiah(h.total)}</b></div>
          <a class="btn block" href="#/checkout" style="margin-top:1.2rem">Checkout</a>
          <a class="btn block outline" href="#/tenant" style="margin-top:.7rem">Lanjutkan Belanja</a></aside></div>`
          : `<div class="empty"><p style="font-size:3rem">🛒</p><p>Keranjangmu masih kosong.</p><a class="btn" href="#/tenant" style="margin-top:1rem">Lihat Menu</a></div>`
      }`;
  }
  el.addEventListener('click', (e) => {
    const g = (a) => {
      const b = e.target.closest(`[${a}]`);
      return b ? Number(b.getAttribute(a)) : null;
    };
    const mn = g('data-min'),
      pl = g('data-plus'),
      dl = g('data-del');
    if (mn) keranjang.ubah(mn, -1);
    else if (pl) keranjang.ubah(pl, 1);
    else if (dl) keranjang.hapus(dl);
    else return;
    gambarUlang();
  });
  el.addEventListener('change', (e) => {
    const c = e.target.closest('[data-cat]');
    if (!c) return;
    const a = keranjang.ambil();
    const x = a.find((i) => i.menu_id === Number(c.dataset.cat));
    if (x) {
      x.catatan = c.value.trim();
      keranjang.simpan(a);
    }
  });
  gambarUlang();
}
