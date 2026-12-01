/**
 * HALAMAN : Detail Menu
 * Rute    : #/menu/:id   (peran: pembeli)
 * API     : GET /api/menu/:id
 * Fungsi  : Foto, harga, jumlah, catatan pembeli (maks 100), tambah ke keranjang.
 */
import { esc, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan, toast } from '../../lib/ui.js';
import { keranjang } from '../../lib/keranjang.js';
import { pindah } from '../../lib/sesi.js';
import { ikon } from './_komponen.js';

export async function halamanMenuDetail(root, { id }) {
  const { menu: m } = await api('GET', '/menu/' + id);
  let jml = 1;
  const off = !m.tersedia || !m.buka;
  const el = tampilkan(
    root,
    `<h1>Detail Menu</h1><p class="sub">Lihat detail menunya, lalu tambahkan ke keranjang</p>
    <div class="card"><div class="detail">${ikon(m, m.id)}
      <div><span class="badge">${esc(m.kategori)}</span>
        <h1 style="margin:.7rem 0 .3rem;font-size:2.1rem">${esc(m.nama)}</h1>
        <div class="big-price">${rupiah(m.harga)}</div>
        <p class="muted" style="margin:.6rem 0 1.2rem">${esc(m.deskripsi) || 'Dari ' + esc(m.tenan_nama)} · <a href="#/tenant/${m.tenant_id}">${esc(m.tenan_nama)}</a></p>
        ${off ? `<div class="err">${!m.tersedia ? 'Menu ini sedang habis.' : 'Tenan sedang tutup.'}</div>` : ''}
        <label>Jumlah</label>
        <div class="stepper" style="margin-bottom:1.2rem"><button id="min" aria-label="Kurangi">–</button><span id="jml">1</span><button class="plus" id="plus" aria-label="Tambah">+</button></div>
        <label for="cat">Catatan Pembeli <span class="muted">(opsional)</span></label>
        <textarea class="input soft" id="cat" maxlength="100" placeholder="Contoh: tanpa sambal, es batu sedikit"></textarea>
        <div class="hint" style="text-align:right" id="cn">0/100</div>
        <button class="btn block" id="add" style="margin-top:1rem" ${off ? 'disabled' : ''}>+ Keranjang</button>
      </div></div></div>`,
  );
  const set = () => {
    el.querySelector('#jml').textContent = jml;
  };
  el.querySelector('#min').onclick = () => {
    jml = Math.max(1, jml - 1);
    set();
  };
  el.querySelector('#plus').onclick = () => {
    jml = Math.min(50, jml + 1);
    set();
  };
  el.querySelector('#cat').addEventListener('input', (e) => {
    el.querySelector('#cn').textContent = `${e.target.value.length}/100`;
  });
  el.querySelector('#add').onclick = () => {
    keranjang.tambah(m, jml, el.querySelector('#cat').value.trim());
    toast('Ditambahkan ke keranjang');
    pindah('/keranjang');
  };
}
