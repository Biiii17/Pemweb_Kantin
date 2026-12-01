/**
 * KERANJANG BELANJA
 * Disimpan di localStorage browser, terpisah per akun.
 * Harga dihitung ulang oleh server saat checkout, jadi aman dari manipulasi.
 *   keranjang.ambil/tambah/ubah/hapus/kosong/jumlah
 *   hitung() : subtotal, biaya layanan, diskon, total
 */
import { S } from './state.js';

const kunci = () => 'kansa_keranjang_' + S.user.id;

export const keranjang = {
  ambil() {
    try {
      return JSON.parse(localStorage.getItem(kunci()) || '[]');
    } catch {
      return [];
    }
  },
  simpan(a) {
    try {
      localStorage.setItem(kunci(), JSON.stringify(a));
    } catch {
      /* penuh */
    }
    window.dispatchEvent(new Event('kansa:keranjang'));
  },
  tambah(it, jumlah = 1, catatan = '') {
    const a = this.ambil();
    const x = a.find((i) => i.menu_id === it.id);
    if (x) {
      x.jumlah = Math.min(50, x.jumlah + jumlah);
      if (catatan) x.catatan = catatan;
    } else
      a.push({
        menu_id: it.id,
        nama: it.nama,
        harga: it.harga,
        foto: it.foto,
        tenant_id: it.tenant_id,
        tenan_nama: it.tenan_nama,
        jumlah,
        catatan,
      });
    this.simpan(a);
  },
  ubah(id, d) {
    const a = this.ambil();
    const x = a.find((i) => i.menu_id === id);
    if (x) x.jumlah = Math.max(1, Math.min(50, x.jumlah + d));
    this.simpan(a);
  },
  hapus(id) {
    this.simpan(this.ambil().filter((i) => i.menu_id !== id));
  },
  kosong() {
    this.simpan([]);
  },
  jumlah() {
    return this.ambil().reduce((a, i) => a + i.jumlah, 0);
  },
};

export function hitung(items, diskon = 0) {
  const per = {};
  items.forEach((i) => {
    per[i.tenant_id] = (per[i.tenant_id] || 0) + i.harga * i.jumlah;
  });
  const subtotal = Object.values(per).reduce((a, b) => a + b, 0);
  const biaya = Object.values(per).reduce(
    (a, s) => a + Math.round((s * S.pengaturan.biaya_layanan_persen) / 100),
    0,
  );
  return { subtotal, biaya, diskon, total: subtotal - diskon + biaya };
}
