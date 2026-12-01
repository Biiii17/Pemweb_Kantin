/**
 * Membuat akun Super Admin pertama.  Jalankan: npm run buat-admin
 */
require('dotenv').config();
const readline = require('readline');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');

function tanya(rl, teks, rahasia = false) {
  return new Promise((ok) => {
    if (!rahasia) return rl.question(teks, ok);
    const tulis = rl._writeToOutput;
    rl.question(teks, (j) => {
      rl._writeToOutput = tulis;
      process.stdout.write('\n');
      ok(j);
    });
    rl._writeToOutput = (s) => {
      if (s.includes(teks)) process.stdout.write(s);
      else process.stdout.write('*'.repeat(Math.max(0, s.length)));
    };
  });
}

(async () => {
  let [username, nama, password] = process.argv.slice(2);
  if (!username) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    username = await tanya(rl, 'Username admin   : ');
    nama = await tanya(rl, 'Nama lengkap     : ');
    password = await tanya(rl, 'Password (min 8)  : ', true);
    rl.close();
  }
  username = String(username || '')
    .trim()
    .toLowerCase();
  nama = String(nama || 'Admin Kantin').trim();
  if (!/^[a-z0-9._-]{4,30}$/.test(username)) {
    console.error('Username 4–30 karakter (huruf, angka, . _ -).');
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error('Password minimal 8 karakter.');
    process.exit(1);
  }
  try {
    await pool.query(
      "INSERT INTO users (role, nama, username, password_hash) VALUES ('admin',$1,$2,$3)",
      [nama, username, await bcrypt.hash(password, 10)],
    );
    console.log(
      `Admin "${username}" berhasil dibuat. Login di halaman Login dengan username tersebut.`,
    );
  } catch (e) {
    console.error(e.code === '23505' ? 'Username sudah dipakai.' : 'Gagal: ' + e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
