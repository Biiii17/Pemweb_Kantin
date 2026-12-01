/**
 * REAL-TIME (sisi browser)
 * Membuka koneksi SSE ke /api/events dan meneruskan kejadian server ke window:
 *   kansa:status, kansa:pesanan_baru, kansa:pesanan_update, kansa:terhubung
 * Halaman memakai dengar('kansa:status', ...) untuk bereaksi.
 */
let es = null;

export function sambungSSE() {
  tutupSSE();
  es = new EventSource('/api/events');
  ['status', 'pesanan_baru', 'pesanan_update'].forEach((n) =>
    es.addEventListener(n, (e) =>
      window.dispatchEvent(new CustomEvent('kansa:' + n, { detail: JSON.parse(e.data) })),
    ),
  );
  es.addEventListener('terhubung', () => window.dispatchEvent(new Event('kansa:terhubung'))); // sinkron ulang saat tersambung kembali
}

export function tutupSSE() {
  if (es) {
    es.close();
    es = null;
  }
}
