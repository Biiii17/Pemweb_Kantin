/**
 * HALAMAN : Log Aktivitas
 * Rute    : #/admin/audit   (peran: admin)
 * API     : GET /api/admin/audit
 * Fungsi  : 200 aksi admin terakhir.
 */
import { esc, tgl } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { tampilkan } from '../../lib/ui.js';

const aksiLabel = {
  'tenan.buat': 'Membuat tenan',
  'tenan.ubah': 'Mengubah tenan',
  'tenan.pindah_lapak': 'Memindahkan lapak',
  'tenan.suspend': 'Suspend tenan',
  'tenan.aktifkan': 'Mengaktifkan tenan',
  'tenan.hapus': 'Menghapus tenan',
  'voucher.buat': 'Membuat voucher',
  'voucher.ubah': 'Mengubah voucher',
  'voucher.hapus': 'Menghapus voucher',
  'ulasan.hapus': 'Menghapus ulasan',
  'pengaturan.ubah': 'Mengubah pengaturan',
};

export async function halamanAdminAudit(root) {
  const { audit } = await api('GET', '/admin/audit');
  tampilkan(
    root,
    `<h1>Log Aktivitas Admin</h1><p class="sub">200 aktivitas terakhir (suspend, hapus, moderasi, dll.)</p>
    <div class="table-wrap"><table><tr><th>Waktu</th><th>Admin</th><th>Aksi</th><th>Detail</th></tr>
    ${
      audit
        .map(
          (a) =>
            `<tr><td>${tgl(a.created_at)}</td><td>${esc(a.username || '—')}</td><td>${esc(aksiLabel[a.aksi] || a.aksi)}</td><td style="white-space:normal;font-size:.8rem;color:var(--muted)">${esc(
              Object.entries(a.detail)
                .map(([k, x]) => `${k}: ${x}`)
                .join(' · '),
            )}</td></tr>`,
        )
        .join('') || '<tr><td colspan="4" class="empty">Belum ada aktivitas.</td></tr>'
    }</table></div>`,
  );
}
