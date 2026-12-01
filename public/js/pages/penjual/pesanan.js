/**
 * HALAMAN : Pesanan Masuk
 * Rute    : #/penjual   (peran: penjual)
 * API     : GET /api/penjual/pesanan, POST /api/penjual/pesanan/verifikasi, /:id/selesai, /:id/diambil
 * Fungsi  : Tiga kolom: Menunggu Verifikasi → Sedang Diproses → Siap Diambil. Update real-time.
 */
import { dengar } from '../../lib/state.js';
import { esc, rupiah, tgl } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat, tampilkan, toast } from '../../lib/ui.js';

export async function halamanPesananPenjual(root) {
  let toko = (await api('GET', '/penjual/toko')).tenan;
  let data = [];
  const el = tampilkan(root, '');
  const muat = async () => {
    data = (await api('GET', '/penjual/pesanan')).pesanan;
    gambar();
  };
  const kartu = (
    o,
    aksi,
    label,
  ) => `<div class="o-card"><div class="row"><span class="kd">${esc(o.kode)}</span><span class="spacer"></span><span class="badge">${o.tipe === 'dine_in' ? 'Dine in' : 'Takeaway'}</span></div>
    <small class="muted">${esc(o.pembeli_nama)} · ${tgl(o.created_at)}</small>
    <ul>${o.items.map((i) => `<li><b>${i.jumlah}×</b> ${esc(i.nama)}${i.catatan ? `<small>Catatan: ${esc(i.catatan)}</small>` : ''}</li>`).join('')}</ul>
    <div class="row" style="justify-content:space-between"><b>${rupiah(o.total)}</b><button class="btn sm ${aksi === 'selesai' ? 'green' : ''}" data-a="${aksi}" data-id="${o.id}" data-kode="${esc(o.kode)}">${label}</button></div></div>`;
  function gambar() {
    const k = (s) => data.filter((o) => o.status === s);
    const kol = (judul, s, aksi, label, kosong) =>
      `<div class="col"><h3>${judul}<span class="badge">${k(s).length}</span></h3>${
        k(s)
          .map((o) => kartu(o, aksi, label))
          .join('') || `<p class="empty">${kosong}</p>`
      }</div>`;
    el.innerHTML = `<div class="row"><h1>Pesanan Masuk</h1><span class="spacer"></span><span class="live">Real-time</span>
        <button class="btn sm ${toko.buka ? 'green' : 'danger'}" id="buka">${toko.buka ? '● Toko Buka' : '○ Toko Tutup'}</button></div>
      <p class="sub">Verifikasi kode antrean pembeli, siapkan pesanan, lalu tekan “Sudah Selesai”.</p>
      <form class="verif" id="vf"><input class="input" id="kode" placeholder="Masukkan kode antrean" maxlength="20" inputmode="numeric" autocomplete="off" aria-label="Kode antrean"><button class="btn">Verifikasi</button></form>
      <div class="kanban">${kol('Menunggu Verifikasi', 'dibuat', 'verif', 'Verifikasi', 'Tidak ada pesanan baru.')}
        ${kol('Sedang Diproses', 'diproses', 'selesai', 'Sudah Selesai', 'Belum ada yang diproses.')}
        ${kol('Siap Diambil', 'siap', 'diambil', 'Sudah Diambil', 'Tidak ada pesanan menunggu diambil.')}</div>
      <p class="muted" style="margin-top:1rem">Selesai hari ini: <b>${k('selesai').length}</b> pesanan</p>`;
  }
  el.addEventListener('click', async (e) => {
    try {
      const b = e.target.closest('[data-a]');
      if (b) {
        b.disabled = true;
        const { a, id, kode } = b.dataset;
        if (a === 'verif') await api('POST', '/penjual/pesanan/verifikasi', { kode });
        else await api('POST', `/penjual/pesanan/${id}/${a}`);
        toast(
          a === 'selesai'
            ? 'Pembeli diberi tahu: pesanan siap diambil'
            : a === 'verif'
              ? 'Pesanan diverifikasi'
              : 'Pesanan selesai',
        );
        await muat();
      } else if (e.target.closest('#buka')) {
        toko = (await api('PUT', '/penjual/toko', { buka: !toko.buka })).tenan;
        toast(toko.buka ? 'Toko dibuka' : 'Toko ditutup');
        gambar();
      }
    } catch (err) {
      galat(err);
      muat().catch(() => {});
    }
  });
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = el.querySelector('#kode');
    try {
      await api('POST', '/penjual/pesanan/verifikasi', { kode: inp.value });
      toast('Pesanan diverifikasi, mulai diproses');
      await muat();
    } catch (err) {
      galat(err);
    }
  });
  dengar('kansa:pesanan_baru', () => {
    toast('🔔 Pesanan baru masuk');
    muat().catch(() => {});
  });
  dengar('kansa:pesanan_update', () => muat().catch(() => {}));
  dengar('kansa:terhubung', () => muat().catch(() => {}));
  await muat();
}
