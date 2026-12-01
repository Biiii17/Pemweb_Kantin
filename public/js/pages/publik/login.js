/**
 * HALAMAN : Login
 * Rute    : #/login   (peran: publik)
 * API     : POST /api/auth/login
 * Fungsi  : Satu form untuk semua peran: NIM (mahasiswa) atau username (penjual/admin).
 */
import { api } from '../../lib/api.js';
import { toast } from '../../lib/ui.js';
import { setelahLogin } from '../../lib/sesi.js';

export function halamanLogin(root) {
  root.innerHTML = `<div class="auth-bg"><div class="auth-wrap">
    <div class="auth-brand"><img src="/img/logo.png" alt="UNESA"><h1>KANSA</h1><p>Kantin Teknik UNESA</p></div>
    <form class="auth-card" id="f" autocomplete="on" novalidate>
      <h2>Login</h2>
      <div class="err hidden" id="e"></div>
      <div class="field ico-input"><span class="l">👤</span><input class="input" id="id" name="username" placeholder="NIM / Username" autocomplete="username" required></div>
      <div class="field ico-input"><span class="l">🔒</span><input class="input" id="pw" name="password" type="password" placeholder="Password" autocomplete="current-password" required>
        <button type="button" class="eye" id="eye" aria-label="Tampilkan password">👁</button></div>
      <button class="btn block pill" id="go" style="margin-top:1.4rem;height:54px">Login</button>
      <a class="btn block pill outline" href="#/daftar" style="margin-top:.7rem">Registrasi</a>
      <p class="hint" style="text-align:center;margin-top:1rem">Mahasiswa masuk dengan NIM. Penjual &amp; Admin masuk dengan username.</p>
    </form></div></div>`;
  const $ = (s) => root.querySelector(s);
  $('#eye').onclick = () => {
    const p = $('#pw');
    p.type = p.type === 'password' ? 'text' : 'password';
  };
  $('#f').onsubmit = async (ev) => {
    ev.preventDefault();
    $('#e').classList.add('hidden');
    $('#go').disabled = true;
    try {
      const { user } = await api('POST', '/auth/login', {
        id: $('#id').value,
        password: $('#pw').value,
      });
      await setelahLogin(user);
    } catch (e) {
      $('#e').textContent = e.message;
      $('#e').classList.remove('hidden');
      $('#go').disabled = false;
    }
  };
  if (history.state?.baru) toast('Pendaftaran berhasil. Silakan login.');
}
