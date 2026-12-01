/**
 * HALAMAN : Profil
 * Rute    : #/profil   (peran: semua peran)
 * API     : POST /api/auth/ganti-password, POST /api/auth/logout
 * Fungsi  : Data akun, ganti password, keluar.
 */
import { S } from '../../lib/state.js';
import { esc, inisial } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat, toast } from '../../lib/ui.js';
import { setelahKeluar } from '../../lib/sesi.js';

export async function halamanProfil(root) {
  const u = S.user;
  const peran = { pembeli: 'Mahasiswa', penjual: 'Penjual', admin: 'Admin' }[u.role];
  root.innerHTML = `<div class="page-narrow"><div class="card">
    <div style="text-align:center"><div class="avatar" style="width:96px;height:96px;font-size:1.8rem;margin:0 auto 1rem;border:2px solid var(--blue)">${esc(inisial())}</div>
      <h1>Profil Saya</h1><p class="muted">Data akun ${peran} Kantin UNESA</p></div>
    <div style="margin:1.4rem 0">${[
      ['🧑‍🎓', 'Nama Lengkap', u.nama],
      ...(u.role === 'pembeli'
        ? [
            ['🪪', 'NIM', u.nim],
            ['✉️', 'Email', u.email],
          ]
        : [['🪪', 'Username', u.username]]),
    ]
      .map(
        ([i, l, t]) =>
          `<div class="row" style="border:1px solid var(--line);border-radius:14px;padding:.8rem 1rem;margin-bottom:.8rem;background:#f9fafc;flex-wrap:nowrap"><span style="font-size:1.4rem;background:var(--soft);border-radius:10px;padding:.4rem">${i}</span><div><small class="muted">${l}</small><div><b>${esc(t)}</b></div></div></div>`,
      )
      .join('')}</div>
    <h3 style="margin-bottom:.8rem">Ganti Password</h3>
    <form id="gp" novalidate><div class="err hidden" id="e"></div>
      <div class="field"><label for="lama">Password lama</label><input class="input" id="lama" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="baru">Password baru (min. 8 karakter)</label><input class="input" id="baru" type="password" autocomplete="new-password"></div>
      <div class="field"><label for="kon">Konfirmasi password baru</label><input class="input" id="kon" type="password" autocomplete="new-password"></div>
      <button class="btn block">Simpan Password</button></form>
    <button class="btn block danger" id="out" style="margin-top:1rem">Keluar</button></div></div>`;
  const $ = (s) => root.querySelector(s);
  $('#gp').onsubmit = async (ev) => {
    ev.preventDefault();
    $('#e').classList.add('hidden');
    try {
      await api('POST', '/auth/ganti-password', {
        lama: $('#lama').value,
        baru: $('#baru').value,
        konfirmasi: $('#kon').value,
      });
      ev.target.reset();
      toast('Password berhasil diganti');
    } catch (e) {
      $('#e').textContent = e.message;
      $('#e').classList.remove('hidden');
    }
  };
  $('#out').onclick = async () => {
    try {
      await api('POST', '/auth/logout');
    } catch (e) {
      galat(e);
    }
    setelahKeluar();
  };
}
