/**
 * HALAMAN : Kelola Tenan
 * Rute    : #/admin/tenan   (peran: admin)
 * API     : GET/POST/PUT/DELETE /api/admin/tenan, POST /:id/suspend
 * Fungsi  : Buat akun penjual, ubah/pindah lapak, suspend, hapus.
 */
import { esc, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat, konfirmasi, modal, tampilkan, toast } from '../../lib/ui.js';

export async function halamanAdminTenan(root) {
  const el = tampilkan(root, '');
  let daftar = [];
  const muat = async () => {
    daftar = (await api('GET', '/admin/tenan')).tenan;
    gambar();
  };
  function gambar() {
    el.innerHTML = `<div class="row"><h1>Kelola Tenan</h1><span class="spacer"></span><button class="btn" id="baru">+ Tambah Tenan</button></div><p class="sub">Buat akun penjual, atur lapak, suspend, atau hapus tenan.</p>
      <div class="table-wrap"><table><tr><th>Lapak</th><th>Tenan</th><th>Pemilik</th><th>Username</th><th>Toko</th><th>Akun</th><th class="num">Menu</th><th class="num">Omzet</th><th></th></tr>
      ${
        daftar
          .map(
            (
              t,
            ) => `<tr><td>${t.nomor_lapak}</td><td><b>${esc(t.nama)}</b></td><td>${esc(t.pemilik)}</td><td>${esc(t.username)}</td>
        <td><span class="badge ${t.buka ? 'green' : 'grey'}">${t.buka ? 'Buka' : 'Tutup'}</span></td>
        <td><span class="badge ${t.status === 'aktif' ? 'green' : 'red'}">${t.status === 'aktif' ? 'Aktif' : 'Suspend'}</span></td>
        <td class="num">${t.jumlah_menu}</td><td class="num">${rupiah(t.omzet)}</td>
        <td><div class="row" style="flex-wrap:nowrap"><button class="btn sm outline" data-e="${t.id}">Edit</button>
          <button class="btn sm outline" data-s="${t.id}">${t.status === 'aktif' ? 'Suspend' : 'Aktifkan'}</button><button class="btn sm danger" data-d="${t.id}">Hapus</button></div></td></tr>`,
          )
          .join('') || '<tr><td colspan="9" class="empty">Belum ada tenan.</td></tr>'
      }</table></div>`;
  }
  function form(t = null) {
    const f =
      modal(`<h2>${t ? 'Edit Tenan' : 'Tambah Tenan'}</h2><form id="f" novalidate><div class="err hidden" id="e"></div>
      <div class="two"><div class="field"><label for="nama">Nama tenan</label><input class="input" id="nama" maxlength="100" value="${esc(t?.nama)}"></div>
        <div class="field"><label for="lapak">Nomor lapak</label><input class="input" id="lapak" type="number" min="1" max="999" value="${t?.nomor_lapak ?? ''}"></div></div>
      <div class="field"><label for="pemilik">Nama pemilik</label><input class="input" id="pemilik" maxlength="100" value="${esc(t?.pemilik)}"></div>
      <div class="field"><label for="des">Deskripsi</label><input class="input" id="des" maxlength="200" value="${esc(t?.deskripsi)}" placeholder="Contoh: Nasi, mie, dan bakso"></div>
      ${t ? '' : `<div class="field"><label for="user">Username login penjual</label><input class="input" id="user" maxlength="30" autocomplete="off" placeholder="huruf kecil/angka, min. 4"></div>`}
      <div class="field"><label for="pw">${t ? 'Reset password (kosongkan jika tidak diubah)' : 'Password awal'}</label><input class="input" id="pw" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter"></div>
      <div class="actions"><button type="button" class="btn outline" data-tutup>Batal</button><button class="btn">Simpan</button></div></form>`);
    const $ = (s) => f.el.querySelector(s);
    $('#f').onsubmit = async (ev) => {
      ev.preventDefault();
      const body = {
        nama: $('#nama').value,
        nomor_lapak: $('#lapak').value,
        pemilik: $('#pemilik').value,
        deskripsi: $('#des').value,
        password: $('#pw').value,
      };
      if (!t) body.username = $('#user').value;
      try {
        await api(t ? 'PUT' : 'POST', '/admin/tenan' + (t ? '/' + t.id : ''), body);
        f.tutup();
        toast('Tenan disimpan');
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
      return b ? daftar.find((x) => x.id === Number(b.getAttribute(a))) : null;
    };
    try {
      if (e.target.closest('#baru')) form();
      else if (g('data-e')) form(g('data-e'));
      else if (g('data-s')) {
        const t = g('data-s');
        if (
          await konfirmasi(
            t.status === 'aktif'
              ? `Suspend akun ${t.nama}? Penjual tidak bisa login dan tenan disembunyikan dari pembeli.`
              : `Aktifkan kembali ${t.nama}?`,
            t.status === 'aktif' ? 'Suspend' : 'Aktifkan',
          )
        ) {
          await api('POST', `/admin/tenan/${t.id}/suspend`);
          await muat();
        }
      } else if (g('data-d')) {
        const t = g('data-d');
        if (
          await konfirmasi(
            `Hapus tenan ${t.nama} beserta akun dan menunya secara permanen?`,
            'Hapus',
            true,
          )
        ) {
          await api('DELETE', '/admin/tenan/' + t.id);
          toast('Tenan dihapus');
          await muat();
        }
      }
    } catch (err) {
      galat(err);
    }
  });
  await muat();
}
