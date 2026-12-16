# Panduan Deploy & Konfigurasi Cloudflare D1 — SISKO SMK Al Hikmah

Aplikasi **SISKO SMK Al Hikmah** telah dikonfigurasi sebagai aplikasi full-stack pada **Cloudflare Workers + Static Assets + Cloudflare D1 (SQLite)**:
- Frontend SPA (`dist/`) dilayani langsung oleh Cloudflare Workers Static Assets.
- Backend API (`worker/index.ts`) menangani rute `/api/*`, autentikasi PBKDF2 + sesi token, RBAC multi-peran, serta penyimpanan terpusat di **Cloudflare D1**.
- Tabel D1 dan data awal SMK Al Hikmah (`migrations/0001_init.sql` & `worker/seed.ts`) otomatis diinisialisasi saat permintaan API pertama masuk jika tabel belum ada.

---

## Cara 1 (Paling Mudah): Deploy via GitHub + Binding D1 di Cloudflare Dashboard

Cocok jika proyek terhubung ke Cloudflare Workers Builds (Worker `web-smk`).

### 1. Deploy Aplikasi ke Cloudflare Workers
Di pengaturan proyek Workers Builds (`Workers & Pages` → `web-smk`):
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`

> `wrangler.jsonc` sengaja belum mengunci `database_id` agar proses deploy Git berjalan lancar meskipun database D1 baru dibuat setelah deploy pertama.

### 2. Buat Database Cloudflare D1 & Hubungkan Binding `DB`
1. Buka **Cloudflare Dashboard** → **Storage & Databases** → **D1 SQL Database** → klik **Create**.
2. Beri nama database, misalnya: **`sisko-alhikmah-db`**, lalu klik **Create**.
3. Buka **Workers & Pages** → pilih Worker **`web-smk`**.
4. Masuk ke tab **Settings** → **Bindings** → klik **+ Add**.
5. Pilih tipe **D1 database**:
   - **Variable name**: `DB` *(wajib huruf kapital persis `DB`)*
   - **D1 database**: pilih `sisko-alhikmah-db`
6. Klik **Deploy** / **Save**.

### 3. Aktifkan Akun Administrator TU Pertama
Setelah binding `DB` terhubung, buka situs Anda (`web.smkalhikmah.my.id` atau `*.workers.dev`):
- Klik tombol **Login** di pojok kanan atas.
- Pada kunjungan pertama ke database D1 baru, form **Aktivasi Admin Pertama** akan muncul otomatis untuk membuat akun `admin` dengan kata sandi pilihan Anda (minimal 6 karakter).
- *(Opsional — Via Secret)*: Anda juga dapat menetapkan secret `ADMIN_PASSWORD` di **Workers → Settings → Variables and Secrets → Add (Secret)** agar akun `admin` otomatis aktif menggunakan kata sandi tersebut.
- Setelah masuk sebagai Administrator TU, buka menu **Pengaturan → Manajemen Akun Multi-Login** untuk membuat akun **Guru / Wali Kelas**, **Bendahara Sekolah**, dan **Siswa / Orang Tua**.

---

## Cara 2: Konfigurasi & Migrasi via Wrangler CLI (Terminal)

Cocok jika Anda ingin mengelola `database_id` dan migrasi SQL langsung melalui `wrangler.jsonc`:

1. Login ke Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Buat database D1 baru:
   ```bash
   npm run d1:create
   ```
   Salin `database_id` yang tampil di terminal.
3. Buka `wrangler.jsonc`, hapus komentar pada bagian `d1_databases`, dan isi `database_id` Anda:
   ```jsonc
   "d1_databases": [
     {
       "binding": "DB",
       "database_name": "sisko-alhikmah-db",
       "database_id": "TEMPEL_DATABASE_ID_ANDA_DI_SINI",
       "migrations_dir": "migrations"
     }
   ]
   ```
4. Jalankan migrasi tabel ke D1 remote:
   ```bash
   npm run d1:migrate:remote
   ```
5. *(Opsional)* Tetapkan secret kata sandi admin awal:
   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   ```
6. Build dan deploy ke Cloudflare:
   ```bash
   npm run deploy:cf
   ```

### Pengujian Lokal dengan D1 (Wrangler Dev)
```bash
npm run build
npm run d1:migrate:local
npm run cf:dev
```

---

## Menghubungkan Domain Sekolah (`web.smkalhikmah.my.id`)

Jika muncul error **`DNS_PROBE_FINISHED_NXDOMAIN`**, pastikan domain sudah diarahkan ke Worker `web-smk` di Cloudflare Dashboard:

1. Pastikan zona **`smkalhikmah.my.id`** aktif di Cloudflare (ubah Nameserver di registrar domain `.my.id` Anda ke nameserver Cloudflare jika belum).
2. Buka **Workers & Pages** → pilih Worker **`web-smk`**.
3. Masuk ke tab **Settings** → **Domains & Routes** → klik **+ Add** → pilih **Custom domain**.
4. Masukkan **`web.smkalhikmah.my.id`** lalu klik **Add domain**.
5. Tunggu beberapa menit hingga status sertifikat SSL menjadi aktif, lalu akses `https://web.smkalhikmah.my.id`.

---

## Catatan Penyimpanan Media & Mode Lokal

- **Saat terhubung ke Cloudflare D1**: Seluruh data siswa, guru, absensi, nilai, SPP, jadwal, pengumuman, berita, dan akun pengguna disimpan terpusat di SQLite Cloudflare D1. Untuk lampiran dokumen atau unggahan video langsung, batas maksimal adalah **750 KB/file** agar kompatibel dengan batas baris SQLite D1 (gunakan tautan YouTube/Vimeo/MP4 eksternal untuk video berdurasi panjang).
- **Saat pratinjau lokal tanpa Worker/D1** (misalnya `npm run dev` Vite): Aplikasi otomatis menggunakan `localStorage` browser dengan akun demo standar (`admin / admin123`, `guru / guru123`, `bendahara / bendahara123`, `siswa / siswa123`) agar tetap dapat diuji secara instan.
