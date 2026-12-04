/**
 * UNGGAH FOTO (menu & tenan)
 * --------------------------------------------------------------
 * Foto disimpan DI DALAM DATABASE (tabel `images`), bukan di folder.
 * Alasannya: hosting seperti Vercel tidak menyimpan file permanen, sedangkan database permanen.
 *   - Hanya JPG / PNG / WEBP (isi file diperiksa, bukan hanya nama), maksimal 2 MB
 *   - Alamat foto yang disimpan di menu/tenan: /api/foto/<id>
 *   - sajiFoto() menampilkan foto tersebut (dipasang di server.js)
 *   - hapusFoto() membersihkan foto lama (juga mengenali file lama di folder uploads/)
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../config/db');
const { HttpError } = require('../utils/helper');

const MAKS = 2 * 1024 * 1024;
const MIME_BOLEH = ['image/jpeg', 'image/png', 'image/webp'];

// Folder lama (foto yang dulu diunggah sebelum foto dipindah ke database)
const DIR = process.env.VERCEL
  ? path.join(require('os').tmpdir(), 'uploads')
  : path.join(__dirname, '..', '..', 'uploads');
try {
  fs.mkdirSync(DIR, { recursive: true });
} catch {
  /* tidak masalah: foto baru tidak memakai folder ini */
}

/** Kenali jenis gambar dari isi file (bukan dari nama/pengakuan browser). */
function jenisGambar(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length > 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'image/png';
  if (
    buf.length > 12 &&
    buf.subarray(0, 4).toString() === 'RIFF' &&
    buf.subarray(8, 12).toString() === 'WEBP'
  )
    return 'image/webp';
  return null;
}

// Mesin penyimpanan multer: langsung masuk ke tabel images
const simpanKeDb = {
  _handleFile(req, file, cb) {
    const potongan = [];
    let total = 0;
    let kebesaran = false;
    file.stream.on('data', (c) => {
      total += c.length;
      if (total > MAKS) kebesaran = true;
      else potongan.push(c);
    });
    file.stream.on('error', cb);
    file.stream.on('end', async () => {
      try {
        if (kebesaran || file.stream.truncated)
          return cb(new HttpError(400, 'Ukuran foto maksimal 2 MB'));
        const buf = Buffer.concat(potongan);
        const mime = jenisGambar(buf);
        if (!mime)
          return cb(new HttpError(400, 'File bukan gambar JPG, PNG, atau WEBP yang valid'));
        const { rows } = await pool.query(
          'INSERT INTO images (mime, data) VALUES ($1,$2) RETURNING id',
          [mime, buf],
        );
        cb(null, { imageId: rows[0].id, size: buf.length });
      } catch (e) {
        cb(e);
      }
    });
  },
  _removeFile(req, file, cb) {
    pool.query('DELETE FROM images WHERE id = $1', [file.imageId]).then(() => cb(null), cb);
  },
};

const upload = multer({
  storage: simpanKeDb,
  limits: { fileSize: MAKS, files: 1 },
  fileFilter: (req, file, cb) =>
    MIME_BOLEH.includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, 'Foto harus berformat JPG, PNG, atau WEBP')),
});

/** Alamat foto untuk disimpan di kolom foto (menu/tenan). */
const urlFoto = (file) => (file && file.imageId ? '/api/foto/' + file.imageId : null);

/** Hapus foto lama (dari database, atau file lama di folder uploads/). Aman dipanggil tanpa await. */
function hapusFoto(url) {
  if (!url) return;
  const m = /^\/api\/foto\/(\d+)$/.exec(url);
  if (m) {
    pool.query('DELETE FROM images WHERE id = $1', [Number(m[1])]).catch(() => {});
  } else if (url.startsWith('/uploads/')) {
    fs.unlink(path.join(DIR, path.basename(url)), () => {});
  }
}

/** Rute GET /api/foto/:id — menampilkan foto dari database (publik, di-cache lama). */
async function sajiFoto(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(404).end();
  try {
    const { rows } = await pool.query('SELECT mime, data FROM images WHERE id = $1', [id]);
    if (!rows[0]) return res.status(404).end();
    res.set({
      'Content-Type': rows[0].mime,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', // id foto tidak pernah dipakai ulang
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(rows[0].data);
  } catch (e) {
    next(e);
  }
}

module.exports = { upload, urlFoto, hapusFoto, sajiFoto, DIR, jenisGambar };
