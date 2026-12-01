/**
 * HALAMAN : Voucher & Reward
 * Rute    : #/admin/voucher   (peran: admin)
 * API     : GET/POST/PUT/DELETE /api/admin/voucher
 * Fungsi  : Kelola kode voucher diskon.
 */
import { esc, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat, konfirmasi, modal, tampilkan, toast } from '../../lib/ui.js';

export async function halamanAdminVoucher(root) {
  const el = tampilkan(root, '');
  let daftar = [];
  const muat = async () => {
    daftar = (await api('GET', '/admin/voucher')).voucher;
    gambar();
  };
  function gambar() {
    el.innerHTML = `<div class="row"><h1>Voucher &amp; Reward</h1><span class="spacer"></span><button class="btn" id="baru">+ Voucher Baru</button></div><p class="sub">Mahasiswa memasukkan kode voucher saat checkout (sekali pakai per akun).</p>
      <div class="table-wrap"><table><tr><th>Kode</th><th class="num">Diskon</th><th class="num">Min. belanja</th><th>Berlaku</th><th>Status</th><th class="num">Dipakai</th><th></th></tr>
      ${
        daftar
          .map(
            (
              x,
            ) => `<tr><td><b>${esc(x.kode)}</b></td><td class="num">${rupiah(x.nominal)}</td><td class="num">${rupiah(x.min_belanja)}</td><td>${x.berlaku_mulai} s/d ${x.berlaku_sampai}</td>
        <td><span class="badge ${x.berlaku ? 'green' : 'grey'}">${x.berlaku ? 'Berlaku' : x.aktif ? 'Kedaluwarsa/Belum mulai' : 'Nonaktif'}</span></td><td class="num">${x.klaim}</td>
        <td><div class="row" style="flex-wrap:nowrap"><button class="btn sm outline" data-e="${x.id}">Edit</button><button class="btn sm danger" data-d="${x.id}">Hapus</button></div></td></tr>`,
          )
          .join('') || '<tr><td colspan="7" class="empty">Belum ada voucher.</td></tr>'
      }</table></div>`;
  }
  function form(x = null) {
    const f =
      modal(`<h2>${x ? 'Edit Voucher' : 'Voucher Baru'}</h2><form id="f" novalidate><div class="err hidden" id="e"></div>
      <div class="field"><label for="kode">Kode promo</label><input class="input" id="kode" maxlength="40" value="${esc(x?.kode)}" placeholder="HEALTHYUNESA10" style="text-transform:uppercase"></div>
      <div class="two"><div class="field"><label for="nom">Nominal diskon (Rp)</label><input class="input" id="nom" type="number" min="500" step="500" value="${x?.nominal ?? 5000}"></div>
        <div class="field"><label for="min">Minimal belanja (Rp)</label><input class="input" id="min" type="number" min="0" step="1000" value="${x?.min_belanja ?? 0}"></div></div>
      <div class="two"><div class="field"><label for="mulai">Berlaku mulai</label><input class="input" id="mulai" type="date" value="${x?.berlaku_mulai ?? ''}"></div>
        <div class="field"><label for="sampai">Berlaku sampai</label><input class="input" id="sampai" type="date" value="${x?.berlaku_sampai ?? ''}"></div></div>
      <label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" id="aktif" ${x?.aktif === false ? '' : 'checked'}> Aktif</label>
      <div class="actions"><button type="button" class="btn outline" data-tutup>Batal</button><button class="btn">Simpan</button></div></form>`);
    const $ = (s) => f.el.querySelector(s);
    $('#f').onsubmit = async (ev) => {
      ev.preventDefault();
      const body = {
        kode: $('#kode').value,
        nominal: $('#nom').value,
        min_belanja: $('#min').value,
        berlaku_mulai: $('#mulai').value,
        berlaku_sampai: $('#sampai').value,
        aktif: $('#aktif').checked,
      };
      try {
        await api(x ? 'PUT' : 'POST', '/admin/voucher' + (x ? '/' + x.id : ''), body);
        f.tutup();
        toast('Voucher disimpan');
        await muat();
      } catch (err) {
        $('#e').textContent = err.message;
        $('#e').classList.remove('hidden');
      }
    };
  }
  el.addEventListener('click', async (e) => {
    const g = (a) => {
      const b = e.target.closest(`[${a}]`);
      return b ? daftar.find((q) => q.id === Number(b.getAttribute(a))) : null;
    };
    try {
      if (e.target.closest('#baru')) form();
      else if (g('data-e')) form(g('data-e'));
      else if (g('data-d')) {
        const x = g('data-d');
        if (await konfirmasi(`Hapus voucher ${x.kode}?`, 'Hapus', true)) {
          await api('DELETE', '/admin/voucher/' + x.id);
          await muat();
        }
      }
    } catch (err) {
      galat(err);
    }
  });
  await muat();
}
