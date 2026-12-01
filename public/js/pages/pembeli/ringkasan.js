/**
 * HALAMAN : Ringkasan Pesanan
 * Rute    : #/ringkasan   (peran: pembeli)
 * API     : POST /api/voucher/cek, POST /api/pesanan
 * Fungsi  : Periksa pesanan, pakai voucher, lalu buat pesanan (satu per tenan).
 */
import { S } from '../../lib/state.js';
import { esc, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { foto, galat, tampilkan, toast } from '../../lib/ui.js';
import { hitung, keranjang } from '../../lib/keranjang.js';
import { pindah } from '../../lib/sesi.js';

export async function halamanRingkasan(root) {
  const items = keranjang.ambil();
  if (!items.length) return pindah('/keranjang');
  const el = tampilkan(root, '');
  function gambarUlang() {
    const dsk = S.draf.voucher ? S.draf.voucher.nominal : 0;
    const h = hitung(items, dsk);
    el.innerHTML = `<h1>Ringkasan Pesanan</h1><p class="sub">Pastikan semuanya sudah benar sebelum lanjut</p>
      <div class="card"><div class="row"><h3>Detail Pesanan</h3><span class="spacer"></span><a href="#/keranjang"><b>Ubah</b></a></div>
        ${items
          .map(
            (
              i,
              k,
            ) => `<div class="row" style="padding:.8rem 0;flex-wrap:nowrap"><div style="width:72px;flex:none">${foto(i.foto, '', k, false)}</div>
          <div style="flex:1;min-width:0"><b>${esc(i.nama)}</b><div class="muted" style="font-size:.82rem">${i.catatan ? 'Catatan: ' + esc(i.catatan) : esc(i.tenan_nama)}</div></div>
          <span class="muted">${i.jumlah}x</span><b style="color:var(--blue);min-width:90px;text-align:right">${rupiah(i.harga * i.jumlah)}</b></div>`,
          )
          .join('')}
        <hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">
        <div class="two"><div><div class="muted" style="font-size:.85rem">Lokasi Pengambilan</div><b>${esc(S.pengaturan.lokasi_pengambilan)}</b></div>
          <div><div class="muted" style="font-size:.85rem">Tipe Pesanan</div><b>${S.draf.tipe === 'dine_in' ? 'Dine in' : 'Takeaway'}</b></div></div>
        <hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">
        <label for="vc">Kode voucher</label>
        ${
          S.draf.voucher
            ? `<div class="row"><span class="badge green">${esc(S.draf.voucher.kode)} · −${rupiah(dsk)}</span><button class="btn sm danger" id="vx">Lepas</button></div>`
            : `<div class="row" style="flex-wrap:nowrap"><input class="input" id="vc" placeholder="Masukkan kode (opsional)" maxlength="40" style="max-width:320px"><button class="btn sm outline" id="vp">Pakai</button></div>`
        }
        <hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">
        <div class="ln row" style="justify-content:space-between"><span class="muted">Subtotal</span><span>${rupiah(h.subtotal)}</span></div>
        ${dsk ? `<div class="row" style="justify-content:space-between"><span class="muted">Diskon voucher</span><span>−${rupiah(dsk)}</span></div>` : ''}
        <div class="row" style="justify-content:space-between"><span class="muted">Biaya layanan (${S.pengaturan.biaya_layanan_persen}%)</span><span>${rupiah(h.biaya)}</span></div>
        <div class="row" style="justify-content:space-between;margin:.8rem 0 1.2rem"><h3>Total Pesanan</h3><span class="big-price" style="font-size:1.9rem">${rupiah(h.total)}</span></div>
        <p class="hint" style="margin-bottom:1rem">Pembayaran dilakukan di kasir tenan saat kamu menyebutkan kode pesanan.</p>
        <button class="btn block" id="lanjut">Lanjut</button></div>`;
  }
  el.addEventListener('click', async (e) => {
    try {
      if (e.target.closest('#vp')) {
        const kode = el.querySelector('#vc').value.trim();
        if (!kode) return;
        const r = await api('POST', '/voucher/cek', { kode, subtotal: hitung(items).subtotal });
        S.draf.voucher = r;
        toast('Voucher dipakai');
        gambarUlang();
      } else if (e.target.closest('#vx')) {
        S.draf.voucher = null;
        gambarUlang();
      } else if (e.target.closest('#lanjut')) {
        const b = e.target.closest('#lanjut');
        b.disabled = true;
        b.textContent = 'Memproses…';
        try {
          const r = await api('POST', '/pesanan', {
            tipe: S.draf.tipe,
            voucher: S.draf.voucher?.kode || '',
            items: items.map((i) => ({ menu_id: i.menu_id, jumlah: i.jumlah, catatan: i.catatan })),
          });
          keranjang.kosong();
          S.draf = { tipe: 'dine_in', voucher: null };
          pindah('/kode/' + r.ids.join(','));
        } catch (err) {
          b.disabled = false;
          b.textContent = 'Lanjut';
          throw err;
        }
      }
    } catch (err) {
      galat(err);
    }
  });
  gambarUlang();
}
