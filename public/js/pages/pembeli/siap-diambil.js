/**
 * HALAMAN : Pesanan Siap Diambil
 * Rute    : #/siap/:id   (peran: pembeli)
 * API     : GET /api/pesanan/:id
 * Fungsi  : Pemberitahuan pesanan siap + kode pesanan.
 */
import { esc } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan } from '../../lib/ui.js';
import { pindah } from '../../lib/sesi.js';
import { detailPesanan } from './_komponen.js';

export async function halamanSiapDiambil(root, { id }) {
  const { pesanan: p } = await api('GET', '/pesanan/' + id);
  if (p.status === 'dibuat' || p.status === 'diproses') return pindah('/status/' + id);
  const el = tampilkan(
    root,
    `<div class="center-card" style="margin-top:2rem"><div class="card">
    <div style="background:var(--green-bg);border:1px solid var(--green);border-radius:18px;text-align:center;padding:1.6rem;color:var(--green-d)">
      <div style="font-size:3rem">✅</div><h1 style="color:var(--green-d)">${p.status === 'selesai' ? 'Pesanan Kamu Sudah Diambil' : 'Pesanan Kamu Sudah Siap!'}</h1>
      <p>${p.status === 'selesai' ? 'Terima kasih sudah memesan di KANSA.' : 'Silakan ambil pesananmu.'}</p></div>
    <p class="muted" style="text-align:center;margin-top:1.6rem">Kode Pesanan</p>
    <div style="text-align:center;font-size:2.4rem;font-weight:800;color:var(--navy);margin-bottom:1.6rem">${esc(p.kode)}</div>
    <button class="btn block" id="det">Lihat Detail Pesanan</button>
    <a class="btn block outline" href="#/beranda" style="margin-top:.8rem">Kembali ke Beranda</a></div></div>`,
  );
  el.querySelector('#det').onclick = () => detailPesanan(p);
}
