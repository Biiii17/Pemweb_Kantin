/**
 * UNGGAH FOTO (menu & tenan)
 * Hanya JPG/PNG/WEBP, maksimal 2 MB, disimpan di folder uploads/
 * dengan nama acak. hapusFoto() membersihkan file lama.
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { HttpError } = require('../utils/helper');

const DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(DIR, { recursive: true });
const EKSTENSI = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: DIR,
    filename: (req, file, cb) =>
      cb(null, crypto.randomBytes(12).toString('hex') + (EKSTENSI[file.mimetype] || '')),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    EKSTENSI[file.mimetype]
      ? cb(null, true)
      : cb(new HttpError(400, 'Foto harus berformat JPG, PNG, atau WEBP')),
});

const urlFoto = (file) => (file ? '/uploads/' + file.filename : null);
function hapusFoto(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  fs.unlink(path.join(DIR, path.basename(url)), () => {});
}

module.exports = { upload, urlFoto, hapusFoto, DIR };
