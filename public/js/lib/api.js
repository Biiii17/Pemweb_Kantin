/**
 * PEMANGGIL API
 * api('GET'|'POST'|'PUT'|'DELETE', '/path', body?) -> JSON.
 * Body boleh objek biasa (JSON) atau FormData (unggah foto).
 * Jika sesi habis (401/403), otomatis diarahkan ke halaman login.
 */
import { S } from './state.js';
import { tutupSSE } from './realtime.js';

export async function api(method, path, body) {
  const opt = { method, headers: {}, credentials: 'same-origin' };
  if (body instanceof FormData) opt.body = body;
  else if (body !== undefined) {
    opt.headers['Content-Type'] = 'application/json';
    opt.body = JSON.stringify(body);
  }
  const r = await fetch('/api' + path, opt);
  let j = {};
  try {
    j = await r.json();
  } catch {
    /* bukan JSON */
  }
  if (!r.ok) {
    if ((r.status === 401 || r.status === 403) && !path.startsWith('/auth/login') && S.user) {
      S.user = null;
      tutupSSE();
      location.hash = '#/login';
    }
    const e = new Error(j.error || 'Terjadi kesalahan, coba lagi');
    e.status = r.status;
    throw e;
  }
  return j;
}
