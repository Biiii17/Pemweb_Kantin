/**
 * HALAMAN : Kode Pesanan Kamu
 * Rute    : #/kode/:ids   (peran: pembeli)
 * API     : GET /api/pesanan-banyak
 * Fungsi  : Menampilkan kode antrean untuk disebutkan ke kasir.
 */
import { esc, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan } from '../../lib/ui.js';
import { pindah } from '../../lib/sesi.js';

export async function halamanKodePesanan(root, { ids }) {
  const { pesanan } = await api('GET', '/pesanan-banyak?ids=' + encodeURIComponent(ids));
  if (!pesanan.length) return pindah('/riwayat');
  tampilkan(
    root,
    `<div class="center-card" style="margin-top:0">${pesanan
      .map(
        (p) => `<div class="card" style="margin-bottom:1.2rem">
      <h1 style="text-align:center;font-size:1.7rem">Kode Pesanan Kamu</h1>
      <p class="muted" style="text-align:center">Sebutkan kode ini ke kasir ${esc(p.tenant_nama)} untuk mengambil pesanan</p>
      <div class="kode-box"><small>Kode Pesanan</small><div class="kode">${esc(p.kode)}</div></div>
      <small class="muted">Pesanan</small><p><b>${p.items.map((i) => `${esc(i.nama)}${i.jumlah > 1 ? ' ×' + i.jumlah : ''}`).join(' + ')}</b></p>
      <small class="muted">Total</small><div class="big-price" style="font-size:1.3rem">${rupiah(p.total)}</div>
      <div class="note-ok">Cukup sebutkan kode ini ke kasir.</div>
      <a class="btn block" href="#/status/${p.id}">Lihat Status Pesanan</a></div>`,
      )
      .join('')}</div>`,
  );
}
