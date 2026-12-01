# KANSA — Platform Pemesanan Kantin Teknik UNESA

Satu website untuk tiga peran: **Pembeli (Mahasiswa)**, **Penjual (Tenan)**, dan **Admin (Super User)**.
Frontend: HTML + CSS + JavaScript (tanpa framework). Backend: Node.js (JavaScript) + **PostgreSQL**.
Status pesanan bersifat **real-time** (Server-Sent Events): saat penjual menekan **Sudah Selesai**, halaman pembeli berpindah otomatis ke **Siap Diambil**.

## 1. Prasyarat
- Node.js 18 atau lebih baru (https://nodejs.org)
- PostgreSQL 13+ (dan Navicat untuk mengelola databasenya)

## 2. Instalasi (sekali saja)

**a. Buat database di Navicat**
1. Buka koneksi PostgreSQL Anda → klik kanan koneksi → **New Database**.
2. Nama database: `kansa` (encoding UTF8). Simpan.

**b. Isi pengaturan**
```bash
cp .env.example .env        # Windows: copy .env.example .env
```
Buka `.env`, lalu isi `DB_PASSWORD` (dan `DB_USER`/`DB_PORT` bila berbeda) serta `JWT_SECRET`
(teks acak panjang; buat dengan `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

**c. Pasang dependensi & buat tabel**
```bash
npm install
npm run db:init             # membuat semua tabel di database kansa
```
> Alternatif tanpa terminal: di Navicat buka database `kansa` → **New Query** → tempel isi `db/schema.sql` → **Run**.

**d. Buat akun Super Admin** (tidak ada akun bawaan/demo)
```bash
npm run buat-admin          # akan menanyakan username, nama, password
```

**e. Jalankan**
```bash
npm start                   # buka http://localhost:3000
```

## 3. Cara memakai
1. Login sebagai **Admin** (halaman Login → isi *username* admin) → menu **Tenan** → *Tambah Tenan* (nama tenan, nomor lapak, username & password penjual).
2. Berikan username/password itu ke pemilik lapak. Penjual login → menu **Menu** → tambah menu (foto, harga, kategori) → buka halaman **Pesanan**.
3. Mahasiswa **Registrasi** dengan email UNESA (`@mhs.unesa.ac.id` / `@unesa.ac.id`), login memakai **NIM**, lalu pesan.
4. Alur pesanan: Checkout → **kode pesanan** → pembeli di halaman *Pesanan Diproses* → penjual memasukkan kode (atau klik **Verifikasi**) → memasak → **Sudah Selesai** → pembeli otomatis pindah ke *Siap Diambil* → penjual klik **Sudah Diambil** → masuk riwayat, pembeli bisa memberi rating & ulasan.

## 4. Menyambungkan Navicat
Pakai kredensial yang sama dengan `.env`: Host `localhost`, Port `5432`, User `postgres`, Database `kansa`.
Tabel: `users`, `tenants`, `menus`, `orders`, `order_items`, `vouchers`, `voucher_claims`, `reviews`, `audit_log`, `settings`.
Untuk akses pihak ketiga yang aman, buat user PostgreSQL terpisah dengan hak terbatas, mis.:
```sql
CREATE ROLE navicat_ro LOGIN PASSWORD 'ganti_ini';
GRANT CONNECT ON DATABASE kansa TO navicat_ro;
GRANT USAGE ON SCHEMA public TO navicat_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO navicat_ro;
```
(Kolom `password_hash` berisi hash bcrypt, bukan password asli.)

## 5. Peta kode (supaya tidak bingung)

```
kansa/
├── server.js                  ← titik masuk server (merakit semuanya)
├── .env                       ← pengaturan Anda (database, rahasia)  [buat dari .env.example]
├── db/
│   └── schema.sql             ← seluruh tabel database
├── scripts/                   ← perintah sekali jalan: init-db.js, buat-admin.js
│
├── src/                       ===== BACKEND (Node.js) =====
│   ├── config/db.js           koneksi PostgreSQL + catat audit + baca pengaturan
│   ├── middleware/            auth.js (login/hak akses) · upload.js (foto)
│   ├── routes/                ← SEMUA ENDPOINT API, satu file per peran
│   │   ├── auth.js            daftar, login, logout, ganti password
│   │   ├── pembeli.js         katalog, voucher, checkout, riwayat, ulasan
│   │   ├── penjual.js         toko, menu, pesanan, laporan
│   │   └── admin.js           tenan, voucher, ulasan, laporan, audit, pengaturan
│   ├── services/              realtime.js (SSE) · pesanan.js · laporan.js
│   └── utils/helper.js        validasi input, CSV, pembatas login
│
├── uploads/                   foto menu/tenan yang diunggah (otomatis)
│
└── public/                    ===== FRONTEND (HTML + CSS + JS) =====
    ├── index.html             satu-satunya halaman HTML
    ├── img/                   logo UNESA, foto gedung
    ├── css/                   base → komponen → layout → halaman → responsif
    └── js/
        ├── app.js             titik masuk frontend
        ├── router.js          ← DAFTAR SEMUA HALAMAN (alamat → file)
        ├── shell.js           topbar + menu samping tiap peran
        ├── lib/               alat bantu: state, format, api, ui, keranjang, realtime, sesi
        └── pages/             ← SATU FILE = SATU HALAMAN
            ├── publik/        landing, login, daftar
            ├── pembeli/       beranda, tenant, menu-detail, keranjang, checkout,
            │                  ringkasan, kode-pesanan, status-pesanan, siap-diambil, riwayat
            ├── penjual/       pesanan, menu, laporan, toko
            ├── admin/         ringkasan, tenan, voucher, ulasan, laporan, audit, pengaturan
            └── bersama/       profil, laporan-view (dipakai penjual & admin)
```

### "Saya mau mengubah ..., buka file apa?"
| Keinginan | File |
|---|---|
| Warna tema / font | `public/css/base.css` (variabel di paling atas) |
| Tampilan sebuah halaman | `public/js/pages/<peran>/<nama>.js` (lihat komentar di bagian atas file) |
| Tombol / kartu / pop-up | `public/css/komponen.css` |
| Menu samping (sidebar) | `public/js/shell.js` (tabel `MENU`) |
| Menambah halaman baru | buat file di `pages/`, lalu 1 baris di `public/js/router.js` |
| Aturan checkout & kode pesanan | `src/routes/pembeli.js` (bagian `POST /pesanan`) |
| Alur status pesanan penjual | `src/routes/penjual.js` |
| Persentase biaya & fee | menu **Setelan** di admin (tabel `settings`) |
| Struktur tabel | `db/schema.sql` |
| Teks login / pendaftaran | `public/js/pages/publik/login.js` · `daftar.js` |

**Aturan penulisan:** seluruh kode diformat dengan Prettier (`.prettierrc.json`). Untuk merapikan setelah mengedit: `npx prettier --write .`
Setiap file diawali komentar yang menjelaskan fungsi, rute, dan API yang dipakai.

## 6. Keputusan atas pertanyaan terbuka di PRD (bisa diubah)
| Topik | Yang diterapkan |
|---|---|
| Fee | **Biaya layanan 2%** ditambahkan ke total pembeli (untuk admin); **fee penjualan 2%** dipotong dari penjualan tenan (tampil di laporan sebagai "bersih"). Keduanya terpisah & bisa diubah admin di menu *Setelan*. |
| Pembayaran | Dibayar di kasir tenan saat menyebut kode (belum ada payment gateway). |
| Kode pesanan | `nomor lapak + 3 digit NIM + urutan harian tenan` (mis. `122101`) agar tidak bentrok bila memesan berulang. Keranjang berisi beberapa tenan dipecah menjadi satu pesanan/kode per tenan. |
| Login | Satu form: mahasiswa pakai **NIM**, penjual & admin pakai **username**. |
| Selesai | Penjual menekan **Sudah Diambil** setelah pembeli mengambil pesanan. |
| Voucher | Admin CRUD; mahasiswa memasukkan kode saat checkout (sekali pakai per akun). Kuis voucher **belum** dibuat. |
| Laporan | Hanya pesanan berstatus Selesai; filter tanggal, rekap harian/bulanan, ekspor CSV (bisa dibuka di Excel). Admin bisa memfilter per tenan. |
| Profil | Menampilkan nama, NIM, email + Ganti Password (password tidak ditampilkan). |
| Audit | Aksi admin (buat/ubah/pindah lapak/suspend/hapus tenan, voucher, hapus ulasan, pengaturan) tercatat di `audit_log`. |

Belum termasuk (belum ditentukan di PRD): pembatalan pesanan, laporan keluhan ke tenan, kuis voucher, penanganan pesanan tidak diambil.

## 7. Catatan produksi
- Pasang di belakang HTTPS lalu set `COOKIE_SECURE=true`.
- Jika memakai reverse proxy (Nginx), matikan buffering untuk `/api/events` agar real-time lancar (`proxy_buffering off;`).
- Jika koneksi real-time terputus, browser menyambung ulang otomatis dan menyinkronkan status terakhir (ditambah pengecekan cadangan tiap 10 detik).

## 8. Deploy ke Vercel

Proyek ini memakai Express untuk API dan menyimpan frontend di `public/`. Vercel mengenali
`server.js` sebagai aplikasi Express dan menyajikan isi `public/` sebagai aset statis; tidak perlu
menambahkan `vercel.json` untuk struktur proyek ini. Handler Express diekspor dari `server.js`,
sedangkan pemeriksaan database dan `app.listen()` hanya berjalan saat `npm start` di lokal.

1. Import repository ke Vercel dengan **Root Directory** di folder proyek ini.
2. Tambahkan environment variables pada Vercel (atur untuk Production dan Preview):
   - `DATABASE_URL`: URL PostgreSQL yang dapat diakses dari Vercel. Gunakan URL pooler dari penyedia
     database bila tersedia, dan pastikan koneksinya memakai SSL.
   - `JWT_SECRET`: rahasia acak minimal 32 karakter; jangan gunakan nilai contoh dari `.env.example`.
   - `COOKIE_SECURE`: `true` (website dilayani melalui HTTPS).
   - `EMAIL_DOMAIN`: opsional; default `unesa.ac.id`.
3. Buat tabel pada database hosted dengan menjalankan `db/schema.sql` melalui SQL editor penyedia
   database, atau jalankan `npm run db:init` dari komputer lokal dengan `DATABASE_URL` sementara
   diarahkan ke database tersebut. Buat akun admin dengan `npm run buat-admin` ke database yang sama.
4. Deploy. Jangan mengunggah `.env` atau memasukkan rahasia ke repository.

Vercel Functions tidak menyediakan penyimpanan file lokal yang persisten. Fitur foto yang sekarang
menyimpan berkas di `uploads/` perlu dipindahkan ke object storage (misalnya Vercel Blob atau S3)
agar unggahan dan foto tetap tersedia setelah function berganti instance. SSE saat ini memakai
memori proses; notifikasi lintas instance tidak dijamin, meskipun halaman memiliki sinkronisasi
cadangan berkala. Untuk kebutuhan realtime yang konsisten, gunakan layanan pub/sub bersama.
