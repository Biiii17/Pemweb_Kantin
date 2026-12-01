/**
 * HALAMAN : Pesanan Sedang Diproses
 * Rute    : #/status/:id   (peran: pembeli)
 * API     : GET /api/pesanan/:id + event real-time "kansa:status"
 * Fungsi  : Ruang tunggu; otomatis pindah ke halaman Siap Diambil saat penjual menekan "Sudah Selesai".
 */
import { STATUS, dengar, onLeave } from '../../lib/state.js';
import { esc } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat, tampilkan } from '../../lib/ui.js';
import { pindah } from '../../lib/sesi.js';

export async function halamanStatusPesanan(root, { id }) {
  const el = tampilkan(root, '');
  let hidup = true;
  onLeave(() => {
    hidup = false;
  });
  async function muat() {
    const { pesanan: p } = await api('GET', '/pesanan/' + id);
    if (!hidup) return;
    if (p.status === 'siap' || p.status === 'selesai') return pindah('/siap/' + id); // auto-redirect
    const s = STATUS[p.status];
    el.innerHTML = `<div class="center-card" style="margin-top:3rem"><div class="card state">
      <div class="emo">🧑‍🍳</div><h1 style="margin:.5rem 0">Pesanan Sedang Diproses</h1>
      <p class="muted" style="margin-bottom:1rem">Status Pesanan</p>
      <div class="badge red" style="display:block;border-radius:12px;padding:1rem;font-size:1rem">Merah: ${esc(s.label)} — ${esc(s.info)}</div>
      <p class="muted" style="margin:1.2rem 0 .2rem">Kode pesanan · ${esc(p.tenant_nama)}</p><div class="kode" style="font-size:2rem;font-weight:800;color:var(--navy)">${esc(p.kode)}</div>
      <div class="btn block green" style="margin-top:1.4rem;cursor:default"><span class="live" style="color:#fff">Jika sudah siap, halaman pindah otomatis</span></div>
      <a href="#/riwayat" style="display:inline-block;margin-top:1rem">Lihat semua pesanan</a></div></div>`;
  }
  dengar('kansa:status', (e) => {
    if (String(e.detail.id) === String(id)) muat().catch(galat);
  });
  dengar('kansa:terhubung', () => muat().catch(() => {})); // sinkron ulang setelah koneksi putus
  const poll = setInterval(() => muat().catch(() => {}), 10000); // cadangan bila koneksi real-time terblokir
  onLeave(() => clearInterval(poll));
  await muat();
}
