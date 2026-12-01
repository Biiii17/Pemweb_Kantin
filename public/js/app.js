/**
 * TITIK MASUK FRONTEND
 * 1. Cek apakah pengguna masih login (cookie sesi)
 * 2. Jika ya, sambungkan real-time & muat pengaturan
 * 3. Mulai router
 * Struktur: lib/ (alat bantu) · shell.js (kerangka) · router.js (daftar halaman) · pages/ (satu file per halaman)
 */
import { S } from './lib/state.js';
import { api } from './lib/api.js';
import { sambungSSE } from './lib/realtime.js';
import { render } from './router.js';

async function mulai() {
  try {
    const { user } = await api('GET', '/auth/me');
    S.user = user;
    if (user.role === 'pembeli') Object.assign(S.pengaturan, await api('GET', '/pengaturan'));
    sambungSSE();
  } catch {
    S.user = null; // belum login
  }
  window.addEventListener('hashchange', render);
  render();
}

mulai();
