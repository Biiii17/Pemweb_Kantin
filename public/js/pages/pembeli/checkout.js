/**
 * HALAMAN : Pilih Lokasi & Tipe Pesanan
 * Rute    : #/checkout   (peran: pembeli)
 * API     : —
 * Fungsi  : Pilih Dine in / Takeaway.
 */
import { S } from '../../lib/state.js';
import { esc } from '../../lib/format.js';
import { keranjang } from '../../lib/keranjang.js';
import { tampilkan } from '../../lib/ui.js';
import { pindah } from '../../lib/sesi.js';

export async function halamanCheckout(root) {
  if (!keranjang.ambil().length) return pindah('/keranjang');
  const el = tampilkan(
    root,
    `<h1>Pilih Lokasi &amp; Tipe Pesanan</h1><p class="sub">Tentukan di mana kamu mau mengambil pesanan</p>
    <div class="card"><div class="field"><label>Lokasi Pengambilan</label>
      <select class="input soft" id="lok" style="max-width:640px"><option>${esc(S.pengaturan.lokasi_pengambilan)}</option></select></div>
      <label>Tipe Pesanan</label>
      <div class="two" style="max-width:820px" id="tipe">
        <label class="radio-card" data-t="dine_in"><b><i></i> Dine in</b><small>Makan di tempat, di area kantin</small></label>
        <label class="radio-card" data-t="takeaway"><b><i></i> Takeaway</b><small>Dibawa pulang, dibungkus</small></label></div>
      <div style="display:flex;gap:.8rem;margin-top:2rem"><a class="btn outline" href="#/keranjang">Kembali</a><a class="btn block" href="#/ringkasan" style="flex:1">Lanjut</a></div></div>`,
  );
  const tandai = () =>
    el
      .querySelectorAll('.radio-card')
      .forEach((c) => c.classList.toggle('on', c.dataset.t === S.draf.tipe));
  el.querySelector('#tipe').addEventListener('click', (e) => {
    const c = e.target.closest('.radio-card');
    if (c) {
      S.draf.tipe = c.dataset.t;
      tandai();
    }
  });
  tandai();
}
