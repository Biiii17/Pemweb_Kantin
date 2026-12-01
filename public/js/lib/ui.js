/**
 * KOMPONEN TAMPILAN KECIL
 *   tampilkan() : isi area halaman dengan HTML dan kembalikan elemennya
 *   toast(), galat() : pesan singkat di pojok layar
 *   modal(), konfirmasi() : jendela pop-up
 *   foto() : kotak foto (atau placeholder pastel jika belum ada foto)
 */
import { onLeave } from './state.js';
import { esc } from './format.js';

export function toast(pesan, merah = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (merah ? ' err' : '');
  el.textContent = pesan;
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), 3800);
}

export const galat = (e) => toast(e.message || 'Terjadi kesalahan', true);

export function modal(html) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const tutup = () => ov.remove();
  ov.addEventListener('mousedown', (e) => {
    if (e.target === ov) tutup();
  });
  ov.addEventListener('click', (e) => {
    if (e.target.closest('[data-tutup]')) tutup();
  });
  document.body.append(ov);
  onLeave(tutup);
  return { el: ov.firstElementChild, tutup };
}

export function konfirmasi(pesan, label = 'Ya, lanjutkan', bahaya = false) {
  return new Promise((ok) => {
    const m = modal(`<h2>Konfirmasi</h2><p>${esc(pesan)}</p>
      <div class="actions"><button class="btn outline" data-tutup>Batal</button><button class="btn ${bahaya ? 'danger' : ''}" id="ya">${esc(label)}</button></div>`);
    m.el.querySelector('#ya').onclick = () => {
      m.tutup();
      ok(true);
    };
    m.el.querySelector('[data-tutup]').addEventListener('click', () => ok(false));
  });
}

export function foto(url, nama = '', i = 0, label = true) {
  return `<div class="ph c${Math.abs(i) % 4}">${url ? `<img src="${esc(url)}" alt="${esc(nama)}" loading="lazy">` : label ? `Foto<br>${esc(nama)}` : ''}</div>`;
}

/** Isi area halaman dengan HTML (dibungkus <div class="v"> agar listener tidak menumpuk). */
export function tampilkan(root, html) {
  root.innerHTML = `<div class="v">${html}</div>`;
  return root.firstElementChild;
}
