/**
 * STATE BERSAMA
 *   S          : data sesi (pengguna login, pengaturan, draf checkout)
 *   STATUS     : label & warna status pesanan
 *   onLeave()  : daftarkan fungsi pembersih saat pindah halaman
 *   dengar()   : pasang listener window yang otomatis dilepas saat pindah halaman
 */

export const S = {
  user: null,
  pengaturan: { biaya_layanan_persen: 2, lokasi_pengambilan: 'Kantin Teknik UNESA' },
  keluar: [],
  draf: { tipe: 'dine_in', voucher: null },
};

export const onLeave = (fn) => S.keluar.push(fn);

export const dengar = (ev, fn) => {
  window.addEventListener(ev, fn);
  onLeave(() => window.removeEventListener(ev, fn));
};

export const STATUS = {
  dibuat: { label: 'Belum Siap', cls: 'red', info: 'Menunggu verifikasi penjual' },
  diproses: { label: 'Sedang Diproses', cls: 'grey', info: 'Makanan sedang disiapkan' },
  siap: { label: 'Siap Diambil', cls: 'green', info: 'Silakan ambil pesananmu' },
  selesai: { label: 'Selesai', cls: 'green', info: 'Pesanan sudah diambil' },
};
