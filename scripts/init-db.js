/**
 * Membuat semua tabel dari db/schema.sql.  Jalankan: npm run db:init
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Skema database KANSA berhasil dibuat/diperbarui.');
  } catch (e) {
    console.error('Gagal membuat skema:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
