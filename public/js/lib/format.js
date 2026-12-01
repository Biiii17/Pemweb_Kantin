/**
 * PEMFORMAT TEKS
 *   esc()      : amankan teks sebelum disisipkan ke HTML (cegah XSS) — WAJIB dipakai
 *   rupiah(), tgl(), bintang(), hariIni(), awalBulan(), namaDepan(), inisial()
 */
import { S } from './state.js';

export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

export const tgl = (d) =>
  new Date(d)
    .toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    .replace(/(\d{2})\.(\d{2})$/, '$1:$2');

export const hariIni = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

export const awalBulan = () => hariIni().slice(0, 8) + '01';

export const bintang = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

export const namaDepan = () => (S.user?.nama || '').split(' ')[0] || 'Kamu';

export const inisial = () =>
  (S.user?.nama || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();
