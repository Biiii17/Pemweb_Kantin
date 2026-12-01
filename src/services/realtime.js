/**
 * REAL-TIME (Server-Sent Events)
 * Browser membuka satu koneksi ke /api/events. Saat status pesanan berubah,
 * server memanggil kirim(userId, event, data) dan halaman pengguna itu
 * langsung diperbarui — inilah yang membuat pembeli pindah otomatis ke
 * halaman "Siap Diambil" tanpa refresh.
 */
const klien = new Map(); // userId -> Set<res>

function langgan(req, res) {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 2000\n\n');
  const id = req.user.id;
  if (!klien.has(id)) klien.set(id, new Set());
  klien.get(id).add(res);
  const detak = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => {
    clearInterval(detak);
    const s = klien.get(id);
    if (s) {
      s.delete(res);
      if (!s.size) klien.delete(id);
    }
  });
  res.write(`event: terhubung\ndata: {}\n\n`);
}

function kirim(userId, event, data) {
  const s = klien.get(userId);
  if (!s) return;
  const pesan = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of s) res.write(pesan);
}

module.exports = { langgan, kirim };
