-- =====================================================================
-- KANSA - Skema database PostgreSQL
-- Dapat dijalankan berulang (idempotent). Jalankan: npm run db:init
-- atau buka file ini di Navicat (Query) lalu Run.
-- =====================================================================

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  role          VARCHAR(10)  NOT NULL CHECK (role IN ('admin','penjual','pembeli')),
  nama          VARCHAR(100) NOT NULL,
  nim           VARCHAR(20)  UNIQUE,
  email         VARCHAR(150) UNIQUE,
  username      VARCHAR(50)  UNIQUE,
  password_hash TEXT         NOT NULL,
  status        VARCHAR(10)  NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','suspend')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT users_identitas CHECK (
    (role = 'pembeli' AND nim IS NOT NULL AND email IS NOT NULL) OR
    (role IN ('admin','penjual') AND username IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS tenants (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  nomor_lapak  INTEGER NOT NULL UNIQUE CHECK (nomor_lapak BETWEEN 1 AND 999),
  nama         VARCHAR(100) NOT NULL,
  deskripsi    VARCHAR(200) NOT NULL DEFAULT '',
  foto         VARCHAR(200),
  buka         BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS menus (
  id         SERIAL PRIMARY KEY,
  tenant_id  INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  nama       VARCHAR(100) NOT NULL,
  deskripsi  VARCHAR(300) NOT NULL DEFAULT '',
  harga      INTEGER NOT NULL CHECK (harga > 0),
  kategori   VARCHAR(20) NOT NULL DEFAULT 'Makanan' CHECK (kategori IN ('Makanan','Minuman','Camilan')),
  foto       VARCHAR(200),
  tersedia   BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_menus_tenant ON menus(tenant_id);

CREATE TABLE IF NOT EXISTS orders (
  id            SERIAL PRIMARY KEY,
  kode          VARCHAR(20) NOT NULL,
  urutan        INTEGER NOT NULL,
  tanggal       DATE NOT NULL DEFAULT current_date,
  pembeli_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id     INTEGER REFERENCES tenants(id) ON DELETE SET NULL,
  tenant_nama   VARCHAR(100) NOT NULL,
  nomor_lapak   INTEGER NOT NULL,
  tipe          VARCHAR(10) NOT NULL CHECK (tipe IN ('dine_in','takeaway')),
  lokasi        VARCHAR(100) NOT NULL,
  subtotal      INTEGER NOT NULL,
  diskon        INTEGER NOT NULL DEFAULT 0,
  biaya_layanan INTEGER NOT NULL DEFAULT 0,   -- dibayar pembeli untuk admin
  fee_penjualan INTEGER NOT NULL DEFAULT 0,   -- dipotong dari penjual
  total         INTEGER NOT NULL,             -- yang dibayar pembeli di kasir
  voucher_kode  VARCHAR(40),
  status        VARCHAR(10) NOT NULL DEFAULT 'dibuat' CHECK (status IN ('dibuat','diproses','siap','selesai')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  diproses_at   TIMESTAMPTZ,
  siap_at       TIMESTAMPTZ,
  selesai_at    TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_kode_harian ON orders(tenant_id, tanggal, kode);
CREATE INDEX IF NOT EXISTS idx_orders_pembeli ON orders(pembeli_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_tenant  ON orders(tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id        SERIAL PRIMARY KEY,
  order_id  INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_id   INTEGER REFERENCES menus(id) ON DELETE SET NULL,
  nama_menu VARCHAR(100) NOT NULL,
  foto      VARCHAR(200),
  harga     INTEGER NOT NULL,
  jumlah    INTEGER NOT NULL CHECK (jumlah > 0),
  catatan   VARCHAR(100) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS vouchers (
  id             SERIAL PRIMARY KEY,
  kode           VARCHAR(40) NOT NULL UNIQUE,
  nominal        INTEGER NOT NULL CHECK (nominal > 0),
  min_belanja    INTEGER NOT NULL DEFAULT 0,
  berlaku_mulai  DATE NOT NULL,
  berlaku_sampai DATE NOT NULL,
  aktif          BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS voucher_claims (
  id         SERIAL PRIMARY KEY,
  voucher_id INTEGER NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id   INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (voucher_id, user_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  pembeli_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id  INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  komentar   VARCHAR(300) NOT NULL DEFAULT '',
  status     VARCHAR(10) NOT NULL DEFAULT 'tampil' CHECK (status IN ('tampil','dihapus')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reviews_tenant ON reviews(tenant_id, status);

CREATE TABLE IF NOT EXISTS audit_log (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  aksi       VARCHAR(60) NOT NULL,
  detail     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  kunci VARCHAR(60) PRIMARY KEY,
  nilai VARCHAR(200) NOT NULL
);
INSERT INTO settings (kunci, nilai) VALUES
  ('biaya_layanan_persen', '2'),
  ('fee_penjualan_persen', '2'),
  ('lokasi_pengambilan',   'Kantin Teknik UNESA')
ON CONFLICT (kunci) DO NOTHING;
