/**
 * FUNGSI BANTU
 *   - HttpError, wrap : penanganan error di rute async
 *   - str/int/tanggal/cekPassword : validasi input
 *   - pembatasGagal   : pembatas percobaan login yang gagal
 *   - csv             : membuat file CSV aman untuk Excel
 */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function str(v, min, max, label) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < min)
    throw new HttpError(
      400,
      min <= 1 ? `${label} wajib diisi` : `${label} minimal ${min} karakter`,
    );
  if (s.length > max) throw new HttpError(400, `${label} maksimal ${max} karakter`);
  return s;
}
function strOpsional(v, max, label) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length > max) throw new HttpError(400, `${label} maksimal ${max} karakter`);
  return s;
}
function int(v, min, max, label) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${label} tidak valid`);
  return n;
}
function tanggal(v, label) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v)))
    throw new HttpError(400, `${label} tidak valid (format YYYY-MM-DD)`);
  return v;
}
function cekPassword(p) {
  if (typeof p !== 'string' || p.length < 8)
    throw new HttpError(400, 'Password minimal 8 karakter');
  if (p.length > 72) throw new HttpError(400, 'Password maksimal 72 karakter');
  return p;
}
const adaDuplikat = (e) => e && e.code === '23505';

// Pembatas percobaan GAGAL (in-memory). Hanya login gagal yang dihitung, per IP+akun dan per IP,
// supaya mahasiswa di jaringan kampus yang sama (satu IP publik) tidak saling terblokir.
function pembatasGagal(maksPerAkun, maksPerIp, jendelaMs) {
  const peta = new Map();
  const ambil = (k) => {
    const now = Date.now();
    let e = peta.get(k);
    if (!e || e.reset < now) {
      e = { n: 0, reset: now + jendelaMs };
      peta.set(k, e);
    }
    return e;
  };
  setInterval(() => {
    const now = Date.now();
    for (const [k, e] of peta) if (e.reset < now) peta.delete(k);
  }, jendelaMs).unref();
  return {
    cek(ip, akun) {
      if (ambil(ip + '|' + akun).n >= maksPerAkun || ambil(ip).n >= maksPerIp)
        throw new HttpError(
          429,
          'Terlalu banyak percobaan login yang gagal. Coba lagi dalam beberapa menit.',
        );
    },
    gagal(ip, akun) {
      ambil(ip + '|' + akun).n++;
      ambil(ip).n++;
    },
    ok(ip, akun) {
      peta.delete(ip + '|' + akun);
    },
  };
}

function csv(baris) {
  const sel = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // cegah formula injection di Excel
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '\uFEFF' + baris.map((b) => b.map(sel).join(',')).join('\r\n');
}

module.exports = {
  HttpError,
  wrap,
  str,
  strOpsional,
  int,
  tanggal,
  cekPassword,
  adaDuplikat,
  pembatasGagal,
  csv,
};
