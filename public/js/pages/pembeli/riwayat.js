/**
 * HALAMAN : Riwayat Pesanan
 * Rute    : #/riwayat   (peran: pembeli)
 * API     : GET /api/pesanan, POST /api/pesanan/:id/ulasan
 * Fungsi  : Tab Semua/Diproses/Selesai, detail pesanan, beri rating & ulasan.
 */
import { STATUS, dengar } from '../../lib/state.js';
import { bintang, esc, rupiah, tgl } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { foto, galat, modal, tampilkan, toast } from '../../lib/ui.js';
import { detailPesanan } from './_komponen.js';

export async function halamanRiwayat(root) {
  let tab = 'semua',
    daftar = [];
  const el = tampilkan(root, '');
  const muat = async () => {
    daftar = (await api('GET', '/pesanan')).pesanan;
    gambarUlang();
  };
  function gambarUlang() {
    const f = daftar.filter(
      (o) =>
        tab === 'semua' || (tab === 'diproses' ? o.status !== 'selesai' : o.status === 'selesai'),
    );
    el.innerHTML = `<h1>Riwayat Pesanan</h1>
      <div class="tabs">${['semua', 'diproses', 'selesai'].map((t) => `<button class="tab ${tab === t ? 'on' : ''}" data-tab="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
      ${
        f.length
          ? f
              .map((o) => {
                const s = STATUS[o.status];
                return `<div class="order-row">${foto(o.items[0]?.foto, '', o.id, false)}
        <div class="info"><h3>${o.items.map((i) => esc(i.nama)).join(' + ')}</h3>
          <div class="muted" style="font-size:.85rem">${esc(o.tenant_nama)} · Kode ${esc(o.kode)}${
            o.items.some((i) => i.catatan)
              ? ' · Catatan: ' +
                esc(
                  o.items
                    .filter((i) => i.catatan)
                    .map((i) => i.catatan)
                    .join(', '),
                )
              : ''
          }</div>
          <div style="color:var(--blue);font-weight:700;margin-top:.2rem">${rupiah(o.total)}</div></div>
        <div class="right"><div class="row"><span class="badge ${s.cls}">${s.label}</span>
          ${
            o.status !== 'selesai'
              ? `<a class="btn sm outline" href="#/${o.status === 'siap' ? 'siap' : 'status'}/${o.id}">Lihat Status</a>`
              : o.rating
                ? `<span class="stars">${bintang(o.rating)}</span>`
                : `<button class="btn sm outline" data-ulas="${o.id}">Beri Ulasan</button>`
          }
          <button class="btn sm outline" data-det="${o.id}">Detail</button></div>
          <small class="muted">${tgl(o.created_at)}</small></div></div>`;
              })
              .join('')
          : '<p class="empty">Belum ada pesanan.</p>'
      }
      <div style="text-align:center;margin-top:2rem"><a class="btn" href="#/beranda" style="min-width:260px">Kembali ke Beranda</a></div>`;
  }
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]'),
      u = e.target.closest('[data-ulas]'),
      d = e.target.closest('[data-det]');
    if (t) {
      tab = t.dataset.tab;
      gambarUlang();
    } else if (d) detailPesanan(daftar.find((o) => o.id === Number(d.dataset.det)));
    else if (u) ulas(Number(u.dataset.ulas));
  });
  function ulas(id) {
    let nilai = 5;
    const m =
      modal(`<h2>Beri Ulasan</h2><div class="star-pick" id="st">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}" class="on" aria-label="${n} bintang">★</button>`).join('')}</div>
      <div class="field" style="margin-top:.6rem"><label for="kom">Komentar (opsional)</label><textarea class="input" id="kom" maxlength="300" placeholder="Bagaimana makanannya?"></textarea></div>
      <div class="actions"><button class="btn outline" data-tutup>Batal</button><button class="btn" id="kirim">Kirim</button></div>`);
    m.el.querySelector('#st').addEventListener('click', (e) => {
      const b = e.target.closest('[data-n]');
      if (!b) return;
      nilai = Number(b.dataset.n);
      m.el
        .querySelectorAll('#st button')
        .forEach((x) => x.classList.toggle('on', Number(x.dataset.n) <= nilai));
    });
    m.el.querySelector('#kirim').onclick = async () => {
      try {
        await api('POST', `/pesanan/${id}/ulasan`, {
          rating: nilai,
          komentar: m.el.querySelector('#kom').value,
        });
        m.tutup();
        toast('Terima kasih atas ulasanmu!');
        await muat();
      } catch (e) {
        galat(e);
      }
    };
  }
  dengar('kansa:status', () => muat().catch(() => {}));
  dengar('kansa:terhubung', () => muat().catch(() => {}));
  await muat();
}
