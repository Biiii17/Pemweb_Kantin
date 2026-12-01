/**
 * TAMPILAN LAPORAN BERSAMA
 * Dipakai halaman laporan Penjual (tokonya sendiri) dan Admin (semua/per tenan):
 * filter tanggal, ringkasan, rekap harian/bulanan, riwayat transaksi, ekspor CSV.
 */
import { awalBulan, esc, hariIni, rupiah } from '../../lib/format.js';
import { api } from '../../lib/api.js';
import { galat } from '../../lib/ui.js';

// Laporan omzet harian/bulanan: dipakai Penjual (tokonya sendiri) dan Admin (semua tenan / per tenan)
export async function laporanView(root, { dasar, admin }) {
  const tenan = admin ? (await api('GET', '/admin/tenan')).tenan : [];
  const el = document.createElement('div');
  root.innerHTML = '';
  root.append(el);
  el.innerHTML = `<h1>${admin ? 'Laporan Omzet Tenan' : 'Laporan Penjualan'}</h1><p class="sub">Rekap pesanan berstatus Selesai</p>
    <form class="filters" id="fl">
      <div class="field"><label for="dari">Dari</label><input class="input" type="date" id="dari" value="${awalBulan()}"></div>
      <div class="field"><label for="sampai">Sampai</label><input class="input" type="date" id="sampai" value="${hariIni()}"></div>
      ${admin ? `<div class="field"><label for="ten">Tenan</label><select class="input" id="ten"><option value="">Semua tenan</option>${tenan.map((t) => `<option value="${t.id}">Lapak ${t.nomor_lapak} · ${esc(t.nama)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><label for="mode">Rekap</label><select class="input" id="mode"><option value="harian">Harian</option><option value="bulanan">Bulanan</option></select></div>
      <button class="btn">Terapkan</button><a class="btn outline" id="csv" href="#">Ekspor CSV</a>
    </form><div id="hasil"></div>`;
  const $ = (s) => el.querySelector(s);
  const qs = () =>
    new URLSearchParams({
      dari: $('#dari').value,
      sampai: $('#sampai').value,
      mode: $('#mode').value,
      ...(admin && $('#ten').value ? { tenant_id: $('#ten').value } : {}),
    }).toString();
  async function muat() {
    try {
      const d = await api('GET', `${dasar}/laporan?${qs()}`);
      $('#csv').href = `/api${dasar}/laporan.csv?${qs()}`;
      const r = d.ringkasan;
      $('#hasil').innerHTML = `<div class="stats">
          <div class="stat"><small>Jumlah pesanan</small><b>${r.jumlah}</b></div>
          <div class="stat"><small>Penjualan</small><b>${rupiah(r.penjualan)}</b></div>
          <div class="stat"><small>Fee penjualan</small><b>${rupiah(r.fee_penjualan)}</b></div>
          ${admin ? `<div class="stat"><small>Biaya layanan (admin)</small><b>${rupiah(r.biaya_layanan)}</b></div>` : `<div class="stat"><small>Pendapatan bersih</small><b>${rupiah(r.bersih)}</b></div>`}</div>
        <h3 style="margin-bottom:.6rem">Rekap ${d.mode}</h3>
        <div class="table-wrap" style="margin-bottom:1.6rem"><table><tr><th>Periode</th><th class="num">Pesanan</th><th class="num">Penjualan</th><th class="num">Fee</th><th class="num">${admin ? 'Biaya layanan' : 'Bersih'}</th></tr>
          ${d.rekap.map((x) => `<tr><td>${esc(x.periode)}</td><td class="num">${x.jumlah}</td><td class="num">${rupiah(x.penjualan)}</td><td class="num">${rupiah(x.fee_penjualan)}</td><td class="num">${rupiah(admin ? x.biaya_layanan : x.bersih)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Tidak ada data pada rentang ini.</td></tr>'}</table></div>
        <h3 style="margin-bottom:.6rem">Riwayat transaksi</h3>
        <div class="table-wrap"><table><tr><th>Waktu</th>${admin ? '<th>Tenan</th>' : ''}<th>Kode</th><th>Pembeli</th><th class="num">Penjualan</th><th class="num">Fee</th></tr>
          ${d.transaksi.map((t) => `<tr><td>${esc(t.waktu_fmt)}</td>${admin ? `<td>${esc(t.tenant_nama)}</td>` : ''}<td>${esc(t.kode)}</td><td>${esc(t.pembeli)}</td><td class="num">${rupiah(t.subtotal)}</td><td class="num">${rupiah(t.fee_penjualan)}</td></tr>`).join('') || `<tr><td colspan="6" class="empty">Belum ada transaksi.</td></tr>`}</table></div>`;
    } catch (e) {
      galat(e);
    }
  }
  $('#fl').onsubmit = (ev) => {
    ev.preventDefault();
    muat();
  };
  $('#csv').addEventListener('click', () => {
    $('#csv').href = `/api${dasar}/laporan.csv?${qs()}`;
  });
  await muat();
}
