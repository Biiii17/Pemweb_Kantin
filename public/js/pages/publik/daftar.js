/**
 * HALAMAN : Daftar Akun
 * Rute    : #/daftar   (peran: publik)
 * API     : POST /api/auth/daftar
 * Fungsi  : Registrasi mahasiswa; email wajib berdomain UNESA.
 */
import { api } from '../../lib/api.js';

export function halamanDaftar(root) {
  root.innerHTML = `<div class="split">
    <div class="left"><img src="/img/logo.png" alt="UNESA"><h1 style="font-size:2.6rem">KANSA</h1><p style="opacity:.85">Buat akun untuk mulai memesan</p></div>
    <div class="right"><form class="card" id="f" novalidate>
      <h1 style="margin-bottom:1.2rem">Daftar Akun</h1>
      <div class="err hidden" id="e"></div>
      <div class="field"><label for="nama">Nama Lengkap</label><input class="input" id="nama" placeholder="Masukkan nama lengkap" autocomplete="name" maxlength="100"></div>
      <div class="field"><label for="nim">NIM</label><input class="input" id="nim" placeholder="Masukkan NIM" inputmode="numeric" maxlength="14"></div>
      <div class="field"><label for="email">Email UNESA</label><input class="input" id="email" type="email" placeholder="nim@mhs.unesa.ac.id" autocomplete="email"></div>
      <div class="field"><label for="pw">Password</label><input class="input" id="pw" type="password" placeholder="Buat password (min. 8 karakter)" autocomplete="new-password"></div>
      <div class="field"><label for="pw2">Konfirmasi Password</label><input class="input" id="pw2" type="password" placeholder="Ulangi password" autocomplete="new-password"></div>
      <button class="btn block" id="go" style="margin-top:1.4rem">Daftar</button>
      <p style="text-align:center;margin-top:1.2rem"><a href="#/login">Sudah punya akun? Masuk di sini</a></p>
    </form></div></div>`;
  const $ = (s) => root.querySelector(s);
  $('#f').onsubmit = async (ev) => {
    ev.preventDefault();
    $('#e').classList.add('hidden');
    $('#go').disabled = true;
    try {
      await api('POST', '/auth/daftar', {
        nama: $('#nama').value,
        nim: $('#nim').value,
        email: $('#email').value,
        password: $('#pw').value,
        konfirmasi: $('#pw2').value,
      });
      history.replaceState({ baru: true }, '');
      location.hash = '#/login';
    } catch (e) {
      $('#e').textContent = e.message;
      $('#e').classList.remove('hidden');
      $('#go').disabled = false;
      window.scrollTo(0, 0);
    }
  };
}
