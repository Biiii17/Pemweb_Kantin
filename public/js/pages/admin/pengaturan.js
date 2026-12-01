/**
 * HALAMAN : Pengaturan
 * Rute    : #/admin/pengaturan   (peran: admin)
 * API     : GET/PUT /api/admin/pengaturan
 * Fungsi  : Persentase biaya layanan, fee penjualan, lokasi pengambilan.
 */
import { esc } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan, toast } from '../../lib/ui.js';

export async function halamanAdminPengaturan(root) {
  const p = await api('GET', '/admin/pengaturan');
  const el = tampilkan(
    root,
    `<h1>Pengaturan</h1><p class="sub">Biaya platform dan lokasi pengambilan.</p>
    <form class="card" id="f" style="max-width:560px" novalidate><div class="err hidden" id="e"></div>
      <div class="field"><label for="bl">Biaya layanan (%) — dibayar pembeli untuk admin</label><input class="input" id="bl" type="number" min="0" max="20" value="${p.biaya_layanan_persen}"></div>
      <div class="field"><label for="fp">Fee penjualan (%) — dipotong dari penjualan tenan</label><input class="input" id="fp" type="number" min="0" max="20" value="${p.fee_penjualan_persen}">
        <div class="hint">Berlaku untuk pesanan baru; pesanan lama tidak berubah.</div></div>
      <div class="field"><label for="lk">Lokasi pengambilan</label><input class="input" id="lk" maxlength="100" value="${esc(p.lokasi_pengambilan)}"></div>
      <button class="btn">Simpan</button></form>`,
  );
  el.querySelector('#f').onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await api('PUT', '/admin/pengaturan', {
        biaya_layanan_persen: el.querySelector('#bl').value,
        fee_penjualan_persen: el.querySelector('#fp').value,
        lokasi_pengambilan: el.querySelector('#lk').value,
      });
      toast('Pengaturan disimpan');
    } catch (err) {
      const e = el.querySelector('#e');
      e.textContent = err.message;
      e.classList.remove('hidden');
    }
  };
}
