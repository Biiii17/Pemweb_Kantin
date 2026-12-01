/**
 * HALAMAN : Profil Toko
 * Rute    : #/penjual/toko   (peran: penjual)
 * API     : GET/PUT /api/penjual/toko
 * Fungsi  : Nama, deskripsi, foto, buka/tutup toko.
 */
import { esc } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { foto, tampilkan, toast } from '../../lib/ui.js';

export async function halamanTokoPenjual(root) {
  let t = (await api('GET', '/penjual/toko')).tenan;
  const el = tampilkan(root, '');
  const gambar = () => {
    el.innerHTML = `<h1>Profil Toko</h1><p class="sub">Lapak nomor <b>${t.nomor_lapak}</b> · diatur oleh admin kantin</p>
      <form class="card" id="f" style="max-width:640px" novalidate><div class="err hidden" id="e"></div>
        <div class="row" style="align-items:flex-start;flex-wrap:nowrap"><div style="width:120px;flex:none">${foto(t.foto, '', t.id)}</div>
          <div style="flex:1"><div class="field"><label for="nama">Nama tenan</label><input class="input" id="nama" maxlength="100" value="${esc(t.nama)}"></div>
          <div class="field"><label for="fo">Foto tenan</label><input class="input" id="fo" type="file" accept="image/jpeg,image/png,image/webp"></div></div></div>
        <div class="field"><label for="des">Deskripsi singkat</label><input class="input" id="des" maxlength="200" value="${esc(t.deskripsi)}" placeholder="Contoh: Nasi, mie, dan bakso"></div>
        <label style="display:flex;gap:.5rem;align-items:center;margin-bottom:1rem"><input type="checkbox" id="buka" ${t.buka ? 'checked' : ''}> Toko sedang buka (menerima pesanan)</label>
        <button class="btn">Simpan</button></form>`;
  };
  gambar();
  el.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = new FormData();
    d.append('nama', el.querySelector('#nama').value);
    d.append('deskripsi', el.querySelector('#des').value);
    d.append('buka', el.querySelector('#buka').checked);
    const f = el.querySelector('#fo').files[0];
    if (f) d.append('foto', f);
    try {
      t = (await api('PUT', '/penjual/toko', d)).tenan;
      toast('Profil toko disimpan');
      gambar();
    } catch (err) {
      const e = el.querySelector('#e');
      e.textContent = err.message;
      e.classList.remove('hidden');
    }
  });
}
