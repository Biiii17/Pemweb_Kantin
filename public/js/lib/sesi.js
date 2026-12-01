/**
 * SESI & NAVIGASI
 *   pindah(path)    : ganti halaman, mis. pindah('/beranda')
 *   setelahLogin()  : simpan pengguna, sambungkan real-time, masuk ke beranda sesuai peran
 *   setelahKeluar() : bersihkan sesi lalu kembali ke landing
 *   BERANDA         : halaman awal tiap peran
 */
import { S } from './state.js';
import { api } from './api.js';
import { sambungSSE, tutupSSE } from './realtime.js';

export const BERANDA = { pembeli: '/beranda', penjual: '/penjual', admin: '/admin' };

export const pindah = (path) => {
  location.hash = '#' + path;
};

export async function setelahLogin(user) {
  S.user = user;
  document.getElementById('app').dataset.shell = ''; // paksa kerangka halaman dibuat ulang
  if (user.role === 'pembeli') {
    try {
      Object.assign(S.pengaturan, await api('GET', '/pengaturan'));
    } catch {
      /* pakai nilai bawaan */
    }
  }
  sambungSSE();
  pindah(BERANDA[user.role]);
}

export function setelahKeluar() {
  S.user = null;
  tutupSSE();
  document.getElementById('app').dataset.shell = '';
  pindah('/');
}
