/**
 * PENGAMAN: bila index.html dibuka langsung (klik dua kali / alamat file:///),
 * website tidak bisa jalan karena butuh server. Tampilkan petunjuk, bukan halaman putih.
 * (Sengaja skrip biasa dengan alamat relatif agar tetap terbaca dari file://)
 */
if (location.protocol === 'file:') {
  document.getElementById('app').innerHTML = `
    <div style="max-width:640px;margin:8vh auto;padding:0 1rem;font-family:system-ui,sans-serif">
      <div class="card">
        <h1 style="color:#1e3a8a;margin-bottom:.6rem">Website belum dijalankan</h1>
        <p style="margin-bottom:1rem">File ini <b>tidak bisa dibuka dengan klik dua kali</b>. KANSA harus dijalankan lewat server:</p>
        <ol style="padding-left:1.2rem;line-height:1.9;margin-bottom:1rem">
          <li>Buka <b>Terminal / Command Prompt</b> di folder <code>kansa</code></li>
          <li>Ketik <code>npm start</code> lalu Enter</li>
          <li>Buka browser ke <b><a href="http://localhost:3000">http://localhost:3000</a></b></li>
        </ol>
        <p class="muted">Belum pernah instalasi? Ikuti langkah di <code>README.md</code> (buat database, isi <code>.env</code>, <code>npm install</code>, <code>npm run db:init</code>, <code>npm run buat-admin</code>).</p>
      </div>
    </div>`;
}
