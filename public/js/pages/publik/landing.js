/**
 * HALAMAN : Landing
 * Rute    : #/   (peran: publik (tanpa login))
 * API     : —
 * Fungsi  : Halaman depan: hero gedung FT UNESA, tombol "Mulai Pesan", 3 keunggulan.
 */
import { S } from '../../lib/state.js';

const header = (aksi) =>
  `<header class="topbar"><a class="brand" href="#/"><img src="/img/logo.png" alt="UNESA"><span>UNESA</span></a><span class="spacer"></span>${aksi}</header>`;

export function halamanLanding(root) {
  const masuk = S.user
    ? '#/' + { pembeli: 'beranda', penjual: 'penjual', admin: 'admin' }[S.user.role]
    : '#/login';
  root.innerHTML = `${header(`<a class="btn pill" href="${masuk}">${S.user ? 'Buka Aplikasi' : 'Login'}</a>`)}
    <section class="hero">
      <div class="txt">
        <h1>KANTIN<br>FT UNESA</h1>
        <h2 style="color:var(--navy)">Mudah, Cepat, Praktis !</h2>
        <p>Pesan makanan favoritmu di Kantin Unesa kapan saja, di mana saja — tanpa antre panjang.</p>
        <div><a class="btn yellow" href="${masuk}">Mulai Pesan</a></div>
      </div>
      <div class="pic" role="img" aria-label="Gedung Fakultas Teknik UNESA"></div>
    </section>
    <section class="fitur">
      <div class="card"><div class="ic">🛒</div><h3>Pesan dari mana saja</h3><p class="muted">Pilih menu dari semua tenan, atur jumlah, tulis catatan, lalu checkout.</p></div>
      <div class="card"><div class="ic">⚡</div><h3>Status real-time</h3><p class="muted">Halamanmu otomatis berpindah begitu pesanan siap diambil. Tanpa refresh.</p></div>
      <div class="card"><div class="ic">⭐</div><h3>Rating &amp; ulasan</h3><p class="muted">Lihat ulasan mahasiswa lain sebelum memesan, dan beri ulasanmu sesudahnya.</p></div>
    </section>`;
}
