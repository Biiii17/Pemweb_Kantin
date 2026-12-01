/**
 * HALAMAN : Menu Toko
 * Rute    : #/penjual/menu   (peran: penjual)
 * API     : GET/POST/PUT/DELETE /api/penjual/menu
 * Fungsi  : Tambah/ubah/hapus menu, unggah foto, tandai stok habis.
 */
import { esc, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { foto, galat, konfirmasi, modal, tampilkan, toast } from '../../lib/ui.js';

export async function halamanMenuPenjual(root) {
  const el = tampilkan(root, '');
  let menu = [];
  const muat = async () => {
    menu = (await api('GET', '/penjual/menu')).menu;
    gambar();
  };
  function gambar() {
    el.innerHTML = `<div class="row"><h1>Menu Toko</h1><span class="spacer"></span><button class="btn" id="tambah">+ Tambah Menu</button></div>
      <p class="sub">Kelola menu dan ketersediaan stok tokomu.</p>
      <div class="menu-grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${
        menu.length
          ? menu
              .map(
                (
                  m,
                  i,
                ) => `<div class="menu-card card" style="padding:1rem;opacity:${m.tersedia ? 1 : 0.7}">
        ${foto(m.foto, m.nama, i)}<b>${esc(m.nama)}</b><span class="badge">${esc(m.kategori)}</span><b style="color:var(--blue)">${rupiah(m.harga)}</b>
        <div class="row" style="justify-content:center"><button class="btn sm ${m.tersedia ? 'outline' : 'danger'}" data-stok="${m.id}">${m.tersedia ? 'Tersedia' : 'Stok Habis'}</button>
          <button class="btn sm outline" data-edit="${m.id}">Edit</button><button class="btn sm danger" data-hapus="${m.id}">Hapus</button></div></div>`,
              )
              .join('')
          : '<p class="empty" style="grid-column:1/-1">Belum ada menu. Klik “Tambah Menu”.</p>'
      }</div>`;
  }
  function form(m = null) {
    const f =
      modal(`<h2>${m ? 'Edit Menu' : 'Tambah Menu'}</h2><form id="mf" novalidate><div class="err hidden" id="e"></div>
      <div class="field"><label for="nama">Nama menu</label><input class="input" id="nama" maxlength="100" value="${esc(m?.nama)}"></div>
      <div class="two"><div class="field"><label for="harga">Harga (Rp)</label><input class="input" id="harga" type="number" min="100" step="500" value="${m?.harga ?? ''}"></div>
        <div class="field"><label for="kat">Kategori</label><select class="input" id="kat">${['Makanan', 'Minuman', 'Camilan'].map((k) => `<option ${m?.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div></div>
      <div class="field"><label for="des">Deskripsi</label><textarea class="input" id="des" maxlength="300">${esc(m?.deskripsi)}</textarea></div>
      <div class="field"><label for="fo">Foto (JPG/PNG/WEBP, maks 2 MB)</label><input class="input" id="fo" type="file" accept="image/jpeg,image/png,image/webp"></div>
      <label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" id="ada" ${m?.tersedia === false ? '' : 'checked'}> Tersedia</label>
      <div class="actions"><button type="button" class="btn outline" data-tutup>Batal</button><button class="btn">Simpan</button></div></form>`);
    f.el.querySelector('#mf').onsubmit = async (ev) => {
      ev.preventDefault();
      const d = new FormData();
      d.append('nama', f.el.querySelector('#nama').value);
      d.append('harga', f.el.querySelector('#harga').value);
      d.append('kategori', f.el.querySelector('#kat').value);
      d.append('deskripsi', f.el.querySelector('#des').value);
      d.append('tersedia', f.el.querySelector('#ada').checked);
      const file = f.el.querySelector('#fo').files[0];
      if (file) d.append('foto', file);
      try {
        await api(m ? 'PUT' : 'POST', '/penjual/menu' + (m ? '/' + m.id : ''), d);
        f.tutup();
        toast('Menu disimpan');
        await muat();
      } catch (err) {
        const e = f.el.querySelector('#e');
        e.textContent = err.message;
        e.classList.remove('hidden');
      }
    };
  }
  el.addEventListener('click', async (e) => {
    const g = (a) => {
      const b = e.target.closest(`[${a}]`);
      return b ? menu.find((x) => x.id === Number(b.getAttribute(a))) : null;
    };
    try {
      if (e.target.closest('#tambah')) form();
      else if (g('data-edit')) form(g('data-edit'));
      else if (g('data-stok')) {
        const m = g('data-stok');
        await api('PUT', '/penjual/menu/' + m.id, { tersedia: !m.tersedia });
        await muat();
      } else if (g('data-hapus')) {
        const m = g('data-hapus');
        if (await konfirmasi(`Hapus menu “${m.nama}”?`, 'Hapus', true)) {
          await api('DELETE', '/penjual/menu/' + m.id);
          toast('Menu dihapus');
          await muat();
        }
      }
    } catch (err) {
      galat(err);
    }
  });
  await muat();
}
