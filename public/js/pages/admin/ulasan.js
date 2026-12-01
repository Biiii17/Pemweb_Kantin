/**
 * HALAMAN : Moderasi Ulasan
 * Rute    : #/admin/ulasan   (peran: admin)
 * API     : GET /api/admin/ulasan, DELETE /api/admin/ulasan/:id
 * Fungsi  : Hapus ulasan yang tidak pantas.
 */
import { bintang, esc, tgl } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat, konfirmasi, tampilkan, toast } from '../../lib/ui.js';

export async function halamanAdminUlasan(root) {
  const el = tampilkan(root, '');
  const muat = async () => {
    const { ulasan } = await api('GET', '/admin/ulasan');
    el.innerHTML = `<h1>Moderasi Ulasan</h1><p class="sub">Hapus ulasan yang mengandung kata-kata tidak sopan.</p>
      <div class="table-wrap"><table><tr><th>Waktu</th><th>Tenan</th><th>Pembeli</th><th>Rating</th><th>Komentar</th><th></th></tr>
      ${
        ulasan
          .map(
            (
              u,
            ) => `<tr style="${u.status === 'dihapus' ? 'opacity:.5' : ''}"><td>${tgl(u.created_at)}</td><td>${esc(u.tenan)}</td><td>${esc(u.pembeli)}</td><td class="stars">${bintang(u.rating)}</td>
        <td style="white-space:normal;max-width:360px">${esc(u.komentar) || '<span class="muted">—</span>'}</td>
        <td>${u.status === 'tampil' ? `<button class="btn sm danger" data-d="${u.id}">Hapus</button>` : '<span class="badge grey">Dihapus</span>'}</td></tr>`,
          )
          .join('') || '<tr><td colspan="6" class="empty">Belum ada ulasan.</td></tr>'
      }</table></div>`;
  };
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    try {
      if (await konfirmasi('Hapus ulasan ini dari tampilan pembeli?', 'Hapus', true)) {
        await api('DELETE', '/admin/ulasan/' + b.dataset.d);
        toast('Ulasan dihapus');
        await muat();
      }
    } catch (err) {
      galat(err);
    }
  });
  await muat();
}
